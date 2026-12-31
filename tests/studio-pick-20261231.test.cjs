'use strict';
/* 31 Dec 2026 (Emmanuel, nine screenshots): the text can be changed in its own box, every saved video of every playlist can be picked, "Watch it"
   opens the video the words are from, and the picture page has buttons that answer. */
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), R = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');
const C = require('../studio/connect-core.js'), X = require('../studio/text-core.js'), RC = require('../studio/remix-core.js');
require('../studio/creator-style-core.js');
const S1 = { id: 's1', creator: 'Tom', handle: '@tom', link: 'https://www.tiktok.com/@tom/video/1', script: 'My soup takes ten minutes and nobody believes me when I tell them.' };
const S2 = { id: 's2', creator: 'Ana', handle: '@ana', link: 'https://www.tiktok.com/@ana/video/2', script: 'I burned the rice and invented dinner for the whole family.' };
const job = (o) => Object.assign({ id: 'j', state: 'preview_ready', payload: { scripts: [S1, S2] }, reports: {} }, o || {});

test('a source is named only when the words are from it', () => {
  assert.strictEqual(X.current(job({ words: 'Something the assistant found somewhere else entirely today.' })).source, null, 'nobody said where it is from: nobody is named (before: the first script)');
  assert.strictEqual(X.current(job({ words: 'I burned the rice, and I invented dinner for the family.' })).source.id, 's2', 'these are the words of the second one');
  assert.strictEqual(X.current(job({ words: 'I burned the rice and invented dinner for the whole family.', reports: { preview: { script: 's1' } } })).source.id, 's2', 'the words count more than a wrong id');
  assert.strictEqual(X.current(job({ words: 'Ganz andere Worte in einer anderen Sprache hier.', reports: { preview: { script: 's1' } } })).source.id, 's1', 'a translation: the id that was named');
  const src = { id: 'V9', creator: 'Mia', link: 'https://www.tiktok.com/@mia/video/9' };
  assert.strictEqual(X.current(job({ payload: { scripts: [S1], pick: { script_id: 'V9', words: 'My own words.', source: src } } })).source, src);
});

test('any saved video can be the source of a picked text, and its address is checked', () => {
  const src = { id: 'V9', creator: 'Mia', handle: '@mia', link: 'https://www.tiktok.com/@mia/video/9', views: 12, hook: 'x', secret: 'no' };
  const pk = C.pickFrom({ script_id: 'V9', words: 'Hello there.', source: src }, job());
  assert.deepStrictEqual(pk.source, { id: 'V9', creator: 'Mia', handle: '@mia', link: src.link, views: 12, hook: 'x' });
  assert.strictEqual(C.pickFrom({ script_id: 'V9', words: 'Hello there.' }, job()), null, 'an id nobody knows and no source: refused as before');
  assert.strictEqual(C.pickFrom({ script_id: 'V9', words: 'Hello.', source: { id: 'other' } }, job()), null);
  assert.strictEqual(C.pickFrom({ script_id: 'V9', words: 'Hello.', source: Object.assign({}, src, { link: 'https://evil.example/tiktok.com/' }) }, job()).source.link, '');
  assert.strictEqual(C.pickFrom({ script_id: 's1', words: 'Hello.', source: src }, job()).source, undefined, 'a script of the job needs none');
  assert.deepStrictEqual(C.pickOf({ payload: { pick: pk } }).source, pk.source);
  assert.match(R('supabase/tx/studio_job_pick_source_20261231.sql'), /octet_length\(p_pick::text\) > 9000/);
  assert.match(R('tools/e2e/studio-world.mjs'), /studio_job_retry_20261230\.sql', 'studio_job_text_20261230\.sql', 'studio_job_pick_source_20261231\.sql/, 'the test world has them too');
});

/* 31 Dec 2026, 13:30: 'rolls', the number of B-rolls. */
/* 31 Dec 2026, later (Emmanuel: "let's remove that manual check, and let ... check if the images are all correct"): no marks any more, one button. Before: big, go, good, mark, retry. */
test('every button of the picture page is one its handler listens for', () => {
  const h = R('studio/handoff.js'), page = h.slice(h.indexOf('function reviewHTML(r)'), h.indexOf('function askPaint(')), tap = h.slice(h.indexOf('function askTap(e)'), h.indexOf('/* ---------- the saved style: what it holds'));
  const made = [...new Set([...page.matchAll(/data-rv="(\w+)"/g)].map((m) => m[1]))].sort();
  assert.deepStrictEqual(made, ['big', 'rolls', 'tune', 'words']);
  made.forEach((k) => assert.ok(tap.includes("k === '" + k + "'"), k + ' answers'));
  assert.doesNotMatch(page, /\bbtn\(|data-ho=/, 'buttons of the other handler were dead here');
});

/* the picker itself, run with a small Studio around it */
function world(n) {
  const sw = Array.from({ length: n }, (_, i) => ({ id: 'V' + i, ts: i, views: i * 10, creator: 'Mia', handle: '@mia', hook: 'Hook <' + i + '>', link: 'https://www.tiktok.com/@mia/video/' + i, transcript: i % 2 ? 'Words of ' + i : '' })), kept = [];
  const W = { StudioStyleCore: globalThis.StudioStyleCore, STUDIO: { L: 'en', sw: () => sw.concat([{ id: 'gone', gone: true }]), lists: () => [{ id: 'p1', name: 'Funny', items: ['V1', 'V2', 'gone'] }], cardWords: (l) => { kept.push(...l); return Promise.resolve(); }, ai: (b) => Promise.resolve(b.link.endsWith('/4') ? {} : { transcript: 'Read now', onscreen: '' }) } };
  new Function('window', R('studio/pick-video.js'))(W); return { PV: W.StudioPickVideo, kept };
}
test('the picker shows every playlist and leaves no video out', async () => {
  const { PV, kept } = world(50), tiles = (h) => (h.match(/data-pv="pick"/g) || []).length;
  const h = PV.html({ badge: true }); assert.strictEqual(tiles(h), 9); assert.match(h, /data-v="" aria-pressed="true">All</); assert.match(h, /data-v="p1" aria-pressed="false">Funny</); assert.match(h, /Show more \(41\)/); assert.match(h, /No text yet/); assert.doesNotMatch(h, /Hook <4/);
  assert.strictEqual(tiles(PV.html({ n: 60 })), 50); assert.doesNotMatch(PV.html({ n: 60 }), /data-pv="more"/);
  assert.strictEqual(tiles(PV.html({ pl: 'p1' })), 2); assert.strictEqual(tiles(PV.html({ extra: [{ id: 's1', script: 'x' }, { id: 'V1', script: 'x' }], n: 90 })), 51, 'a script of the job that is saved already stands there once');
  assert.strictEqual(PV.textOf(PV.find('V3')), 'Words of 3'); assert.strictEqual(PV.find('gone'), null);
  assert.strictEqual(await PV.read(PV.find('V2')), 'Read now'); assert.strictEqual(kept[0].id, 'V2'); assert.strictEqual(kept[0].p.transcript, 'Read now');
  assert.strictEqual(await PV.read(PV.find('V4')), '', 'nothing heard: nothing is kept'); assert.strictEqual(kept.length, 1);
});

test('"Like which video?" shows all of them too', () => {
  const sw = Array.from({ length: 80 }, (_, i) => ({ id: 'V' + i, views: i, link: 'https://www.tiktok.com/@mia/video/' + i, transcript: '' }));
  assert.strictEqual(RC.picks(sw).length, 80); assert.strictEqual(RC.sources(sw).length, 30, 'what goes to the assistant stays short');
  assert.match(R('studio/remix.js'), /StudioPickVideo\.html\(\{pl: LIKE\.pl/);
});

test('the box is typed in, and never painted over by a look at the server', () => {
  const h = R('studio/handoff.js'); assert.doesNotMatch(h, /textPoll/); assert.match(h, /b\.addEventListener\('input', typed\)/); assert.match(h, /isVideo\(src\.link\)/, 'no "Watch it" for a profile address');
  ['en', 'de', 'es'].forEach((l) => ['txMore', 'txLess', 'txPick', 'txLong', 'txRead', 'txNoRead', 'txAgainR', 'rvGo', 'rvSaw', 'rvBig'].forEach((k) => assert.ok(C.t(k, l, { n: 'N', s: 1, i: 1, a: 1 }).length > 3, k + l)));
});
