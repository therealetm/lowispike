'use strict';
/* 31 Dec 2026 (late), Emmanuel, with two screenshots of the Studio's front page: "when you update something, you always have to update
   everything that's connected to it ... There should be an overview of everything that's happening in the backend, like a status report."
   DECISIONS.md "The Studio's front page is a status report". Fixture titles only. */
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path'), vm = require('vm');
const R = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8'), C = require('../studio/connect-core.js'), SRC = R('studio/ai-shelf.js');
const ago = m => new Date(Date.now() - m * 60e3).toISOString(), vid = of => [{ kind: 'video', name: of + '.mp4', of, url: 'https://x.example/' + of }];
function shelf(jobs, o = {}) {
  const store = { 'lowi.auth': JSON.stringify({ user: { id: 'u1' } }) }, els = o.els || [];
  const D = { hidden: false, documentElement: { classList: { contains: c => c === 'st-paged' && !!o.paged } }, addEventListener() { }, querySelector: () => ({}), querySelectorAll: () => els, body: { appendChild() { } }, createElement: () => ({ style: {}, setAttribute() { }, removeAttribute() { }, addEventListener() { }, load() { }, remove() { } }) };
  const W = { document: D, STUDIO: { L: o.L || 'en', esc: s => String(s == null ? '' : s).replace(/[&<>"]/g, c => '&#' + c.charCodeAt(0) + ';') }, StudioConnectCore: C, localStorage: { getItem: k => k in store ? store[k] : null, setItem: (k, v) => { store[k] = String(v); }, removeItem() { } }, StudioConnect: { jobList: () => Promise.resolve({ ok: true, jobs, line: o.line || null, now: new Date().toISOString() }) }, StudioPlan: o.plan, StudioHelper: o.asks && { list: () => o.asks } }; W.parent = W;
  vm.runInNewContext(SRC, { window: W, document: D, setTimeout: () => 1, clearTimeout() { }, setInterval() { }, Date, JSON, Math, String, Array, Object, Promise, isFinite }); return W.StudioShelf;
}
const J = (id, state, x) => ({ id, kind: 'talk_video', state, title: id, created_at: ago(120), files: [], ...x });
const MAKE = J('Bowl', 'approved', { approved_at: ago(40), official_started_at: ago(35), files: vid('preview'), progress: { stage: 'video', at: ago(2), done: 4, of: 10, left: 1200 } });
const BREAK = J('Bread', 'approved', { approved_at: ago(90), official_started_at: ago(85), files: vid('preview'), progress: { stage: 'stuck', was: 'video', at: ago(15), why: 'video_hourly_limit', done: 10, of: 14, left: 2700 } });
const QUIET = J('Pans', 'working', { started_at: ago(15), progress: { stage: 'images', at: ago(12), left: 1500 } });
const LOOK = J('Soup', 'preview_ready', { preview_at: ago(1), files: vid('preview') }), GIVE = J('Salad', 'queued'), DONE = J('Rice', 'ready', { files: vid('official') });

test('one box asks, the report under it names every other video with what is really going on, the ones being made first', async () => {
  const s = shelf([GIVE, MAKE, LOOK, BREAK, QUIET, DONE]); await s.load(true); assert.match(s.nextHTML(), /data-id="Soup"/); const h = s.nowHTML(), ids = [...h.matchAll(/data-id="([^"]+)"/g)].map(x => x[1]);
  assert.deepEqual([...ids].sort(), ['Bowl', 'Bread', 'Pans', 'Rice', 'Salad']); assert.ok(Math.max(...['Bowl', 'Bread', 'Pans'].map(x => ids.indexOf(x))) < Math.min(ids.indexOf('Rice'), ids.indexOf('Salad')));
  assert.equal(ids[0], 'Bowl', 'what really moves is on top');
  assert.match(h, /Making the video clips<\/b><small>4 of 10 done · about 18 min left · last word 2 min ago/); assert.match(h, /Break: video limit for this hour<\/b><small>10 of 14 done · goes on at about \d\d:\d\d/); assert.match(h, /No news from Muse<\/b><small>last word at \d\d:\d\d/);
  assert.equal((h.match(/cs-aib/g) || []).length, 1, 'only what really moves has a bar'); assert.equal((h.match(/<em>Your turn<\/em>/g) || []).length, 2); assert.doesNotMatch(h, /\{\w\}|st-spin/);
});
test('the texts that are written, the last word of the assistant and the seconds of the week stand in it too', async () => {
  const plan = { known: () => true, get: () => ({ more: false, left: 31, used: 14, week: 45 }) }, s = shelf([MAKE], { plan, asks: [{ id: 'a', title: '10 texts for the camera', say: 'Muse is working on it' }] }); await s.load(true); const h = s.nowHTML() + s.roomHTML() + s.usedPage();      /* 1 Jan 2027, late: the numbers stand behind "Read more", the box is its own */
  assert.match(h, /10 texts for the camera/); assert.match(h, /Last heard from Muse at \d\d:\d\d/); assert.match(h, /Used this week: 14\sof 45\sseconds\. 31\sseconds left\./ /* 1 Jan 2027: a sentence that says what the number is */);      /* 31 Dec 2026 (late): a bar now, not a sentence */
  const on = shelf([MAKE], { line: { state: 'on' } }); await on.load(true); assert.match(on.usedPage(), /Muse is here right now/);
  const none = shelf([], {}); await none.load(true); assert.equal(none.nowHTML(), '', 'nothing going on: no box'); /* 31 Dec 2026, 13:38: with a known plan the box is there without a video too: Free or Pro is chosen on it */ const pl = shelf([], { plan }); await pl.load(true); assert.match(pl.roomHTML(), /31 seconds left this week/); assert.match(pl.usedPage(), /Used this week: 14\sof 45\sseconds\. 31\sseconds left\./ /* 1 Jan 2027: a sentence that says what the number is */); assert.match(R('studio/space.js'), /SH\.nextHTML\(\) \+ \(SH\.nowHTML/);
});
test('a video stands once: the row below shows what can be watched, "See all" has every one', async () => {
  const s = shelf([LOOK, MAKE, DONE]); await s.load(true); const h = s.html(); assert.match(h, /data-id="Rice"/); assert.doesNotMatch(h, /data-id="(Soup|Bowl)"/); assert.match(h, /See all <span>3/);
});
test('the same words everywhere, in three languages: the row, the video room, the page', () => {
  const b = C.barOf({ state: 'approved', approved_at: MAKE.approved_at, official_started_at: MAKE.official_started_at, progress: MAKE.progress }); for (const l of ['en', 'de', 'es']) { const n = C.newsOf(b, l); assert.ok(n.head && /4 .* 10/.test(n.sub)); assert.doesNotMatch(n.head + n.sub, /[{}]/); }
  for (const k of ['nwT', 'nwOf', 'nwOn', 'nwLast', 'nwLeft', 'nwYou', 'nwHere', 'nwAll']) assert.equal(new Set(C.TX[k]).size, 3, k); assert.match(R('studio/handoff.js'), /C\.newsOf\(b, L\)/); assert.match(SRC, /C\.newsOf\(b, C\.langOf/);
});
test('no message on top of a page that says it already; and the message has the right picture', async () => {
  const els = [{ getAttribute: () => 'Soup' }], s = shelf([LOOK], { els }); await s.load(true); assert.equal(s.shows('Soup'), true); assert.equal(s.shows('Other'), false); const p = shelf([LOOK], { els, paged: true }); await p.load(true); assert.equal(p.shows('Soup'), false);
  const V = R('video-ready.js'); assert.match(V, /StudioShelf\.shows\(n\.id\)\) return told/); const key = /PK = '(pics\d)'/.exec(SRC)[1]; assert.ok(V.includes("lowi.studio.ai." + key + ".v1"));
});
