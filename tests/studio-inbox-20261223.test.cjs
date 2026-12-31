/* 23 Dec 2026 (owner: "I want you to put all the videos into my app ... and create a button that I press, and it turns everything into a
   PDF so I can send it. I want this simple way." / "the knowledge of the links lives in my app ... one simple tap to export the whole
   knowledge" / "Mach es so effizient wie möglich"): the owner's prepared lists of links on the Download tab (studio/inbox.json,
   studio/inbox.js, studio/home.js), many links pasted at once into the one-line field, and the queue's how:"full" for short videos
   (supabase/functions/tx: caption, said, on screen, shown). */
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path'), vm = require('vm');
const { edgeSource } = require('./lib-edge-source.cjs'), { ownAi } = require('./lib-own-ai.cjs');
const R = (f) => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const INB = R('studio/inbox.js'), HOME = R('studio/home.js'), VW = R('studio/video-words.js'), SH = R('studio/index.html'), TX = R('supabase/functions/tx/index.ts');
const LISTS = JSON.parse(R('studio/inbox.json')), DONE = JSON.parse(R('studio/inbox.json')); LISTS.forEach((l) => { delete l.done; });   /* 31 Dec 2026: the real list is finished; how a card works is tested with the same list as if it were not */
const J = (x) => JSON.parse(JSON.stringify(x));
const flush = async () => { for (let i = 0; i < 12; i++) await new Promise((r) => setImmediate(r)); };
const detect = new Function(/function detect\(text\) \{[\s\S]*?\n {2}\}/.exec(VW)[0] + '; return detect;')();
const oneLine = new Function(/function oneLine\(s\) \{[^\n]*\}/.exec(HOME)[0] + '; return oneLine;')();

/* ---------- the lists ---------- */
test('inbox.json: every list has a plain id, a name in the three languages and https video links, none twice', () => {
  assert.ok(Array.isArray(LISTS) && LISTS.length >= 1);
  const ids = new Set();
  for (const l of LISTS) {
    assert.match(l.id, /^[\w-]{1,60}$/); assert.ok(!ids.has(l.id), 'one id once'); ids.add(l.id);
    for (const k of ['en', 'de', 'es']) assert.ok(typeof l.title[k] === 'string' && l.title[k].length > 3 && l.title[k].length <= 80, l.id + ' title ' + k);
    assert.ok(Array.isArray(l.links) && l.links.length >= 1 && l.links.length <= 500);
    assert.strictEqual(new Set(l.links).size, l.links.length, 'no link twice');
    for (const u of l.links) assert.match(u, /^https:\/\/[^\s<>"']{4,300}$/);
    assert.ok(l.how === 'full' || l.how === '' || l.how === undefined);
  }
});

test('the recipe list of 23 Dec: 91 TikTok links, and the queue\'s detection counts every one of them as its own video', () => {
  const l = LISTS.find((x) => x.id === 'recipes-20261223'); assert.ok(l);
  assert.strictEqual(l.links.length, 91); assert.strictEqual(l.how, 'full');
  assert.ok(l.links.every((u) => /^https:\/\/vm\.tiktok\.com\/[A-Za-z0-9]{9}\/$/.test(u)));
  assert.deepStrictEqual([l.title.en, l.title.de, l.title.es], ['91 recipe videos', '91 Rezept-Videos', '91 vídeos de recetas']);
  const d = detect(l.links.join('\n'));
  assert.strictEqual(d.videos.length, 91); assert.ok(d.videos.every((v) => v.pf === 'TikTok')); assert.deepStrictEqual([d.lists.length, d.profiles.length], [0, 0]);
});

/* ---------- many links pasted into the one-line field ---------- */
test('a list with one link per line, pasted into the Download field: the line breaks become spaces, so the links stay apart', () => {
  const l = LISTS[0].links.slice(0, 5), copied = l.join('\n\n') + ' \n';
  /* what a one-line field does by itself: the line breaks are simply dropped, and the five links read as one */
  assert.strictEqual(detect(copied.replace(/[\r\n]/g, '').trim()).videos.length, 1);
  assert.strictEqual(oneLine(copied), l.join(' '));
  assert.strictEqual(detect(oneLine(copied)).videos.length, 5);
  assert.strictEqual(oneLine('  https://vm.tiktok.com/abc/  '), 'https://vm.tiktok.com/abc/'); assert.strictEqual(oneLine(null), '');
  assert.strictEqual(oneLine('a\r\nb\rc'), 'a b c');
});

test('the Paste button and a paste by hand both go through that step', () => {
  assert.match(HOME, /readText\(\)\.then\(function \(s\) \{ s = oneLine\(s\); if \(s\) \{ f\.value = s; DLSEEN = true; dlPaint\(\); \}/);
  assert.match(HOME, /f\.addEventListener\('paste', function \(e\) \{ var cd = e\.clipboardData, s = cd && cd\.getData \? cd\.getData\('text'\) : ''; if \(!\/\[\\r\\n\]\/\.test\(s\)\) return; e\.preventDefault\(\); f\.value = oneLine\(/);
});

/* ---------- the card ---------- */
function load(o) {
  o = o || {};
  const calls = [], toasts = [], made = [], timers = [], listeners = {}, docL = {};
  const store = Object.assign({}, o.store || {});
  const ls = { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); } };
  const host = { innerHTML: '', hidden: false, style: {}, addEventListener: (k, f) => { (listeners[k] = listeners[k] || []).push(f); } };
  const S = {
    L: o.lang || 'en', esc: (x) => String(x == null ? '' : x).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])), toast: (m) => toasts.push(m),
    tx: (b) => { calls.push(J(b)); return o.tx ? o.tx(b, calls) : Promise.resolve({ ok: true, jobs: [] }); }
  };
  const W = {
    STUDIO: S, localStorage: ls,
    fetch: (u, init) => { calls.push({ fetch: u.replace(/\?t=\d+$/, ''), cache: init && init.cache }); return o.noFile ? Promise.resolve({ ok: false }) : Promise.resolve({ ok: true, json: () => Promise.resolve(J('lists' in o ? o.lists : LISTS)) }); },
    StudioWords: { pdfData: (p) => p.then((d) => { made.push(['pdf', d]); return true; }), copyData: (p) => p.then((d) => { made.push(['copy', d]); return true; }) },
    StudioCreators: { reload: () => { calls.push('creators-reload'); } }, LowiNotice: require('../notice.js')
  };
  const D = { hidden: false, body: { contains: (n) => n === host && !o.gone }, addEventListener: (k, f) => { (docL[k] = docL[k] || []).push(f); } };
  vm.runInNewContext(INB, { window: W, document: D, setTimeout: (f, ms) => { timers.push([f, ms]); return timers.length; }, clearTimeout() { }, encodeURIComponent, RegExp, Promise, JSON, Date, Math, Number, String, Array, Object });
  const tap = (k, id) => listeners.click[0]({ target: { closest: () => ({ disabled: false, getAttribute: (a) => (a === 'data-in' ? k : id || 'recipes-20261223') }) } });
  return { W, S, host, calls, toasts, made, timers, store, tap, IN: W.StudioInbox };
}
const JOB = (o) => Object.assign({ id: 'job-1', kind: 'links', source: LISTS[0].links[0], total: 91, done: 0, failed: 0, status: 'working', title: '91 videos' }, o);

test('the card: the list\'s name, what a tap gives, and one Start button; the file is asked for fresh, the queue is only read', async () => {
  const P = load({ lang: 'de', tx: () => Promise.resolve({ ok: true, jobs: [] }) });
  P.IN.mountCard(P.host); await flush();
  assert.deepStrictEqual(P.calls[0], { fetch: 'inbox.json', cache: 'no-store' });
  assert.deepStrictEqual(P.calls.slice(1), [{ action: 'list' }], 'nothing starts by itself');
  assert.match(P.host.innerHTML, /<b>91 Rezept-Videos<\/b><small>Ein Tipp macht aus jedem Video Text: die Beschreibung, was gesagt wird, den Text im Bild und was gezeigt wird\.<\/small>/);
  assert.match(P.host.innerHTML, /<button type="button" class="st-wb pri" data-in="go" data-id="recipes-20261223">Starten<\/button>/);
  assert.deepStrictEqual(P.host.innerHTML.match(/data-in="(\w+)"/g), ['data-in="go"', 'data-in="del"'], '30 Dec 2026: the owner asked to be able to delete it, before the start too'); assert.strictEqual(P.host.hidden, false);
  assert.strictEqual(P.timers.length, 0, 'nothing is running, so nothing is asked again');
});

test('Start: all 91 links go to the queue at once with how:"full", the phone remembers the job, and the card shows how far it is', async () => {
  let jobs = [];
  const P = load({ tx: (b) => { if (b.action === 'start') { jobs = [JOB({ done: 0 })]; return Promise.resolve({ ok: true, jobs: ['job-1'], how: 'full' }); } return Promise.resolve({ ok: true, jobs, wait: null }); } });
  P.IN.mountCard(P.host); await flush();
  P.tap('go'); P.tap('go'); await flush();
  const starts = P.calls.filter((c) => c.action === 'start'); assert.strictEqual(starts.length, 1, 'a second tap starts nothing');
  assert.deepStrictEqual([starts[0].how, starts[0].want, starts[0].text.split('\n').length, starts[0].text.split('\n')[90]], ['full', 0, 91, 'https://vm.tiktok.com/ZGdVNBAG1/']);
  assert.deepStrictEqual(JSON.parse(P.store['lowi.studio.inbox.v1']), { 'recipes-20261223': { job: 'job-1' } });
  assert.ok(P.calls.includes('creators-reload'));
  assert.match(P.host.innerHTML, /<small>Keeps going when you close the app\.<\/small><small role="status">0 of 91 done<\/small>/);
  assert.match(P.host.innerHTML, /<div class="vw-bar run"><i style="width:0%"><\/i><\/div>/); assert.deepStrictEqual(P.host.innerHTML.match(/data-in="(\w+)"/g), ['data-in="see"'], 'while it works the only tap is the card itself (changed 23 Dec evening, why: "Let me be able to click in and see which video")');
  assert.deepStrictEqual(P.timers.map((x) => x[1]), [5000], 'it looks again in five seconds');
  jobs = [JOB({ done: 37, failed: 2 })]; P.timers[0][0](); await flush();
  assert.match(P.host.innerHTML, /37 of 91 done · 2 could not be read/); assert.match(P.host.innerHTML, /width:43%/);
});

test('finished: "PDF of everything" and "Copy text" hand over exactly this job under the list\'s own name; the failed can be tried again; the card can go', async () => {
  const P = load({ store: { 'lowi.studio.inbox.v1': JSON.stringify({ 'recipes-20261223': { job: 'job-1' } }) },
    tx: (b) => (b.action === 'text' ? Promise.resolve({ ok: true, job: { title: '91 videos', source: 'x' }, items: [{ title: 'a', url: 'u', text: 'CAPTION:\nc' }] }) : Promise.resolve({ ok: true, jobs: [JOB({ status: 'done', done: 88, failed: 3 })] })) });
  P.IN.mountCard(P.host); await flush();
  assert.match(P.host.innerHTML, /<small>Finished\. Every video is filed under its creator\.<\/small><small role="status">88 of 91 done<\/small>/); assert.match(P.host.innerHTML, /<b>3 could not be read<\/b>[\s\S]*data-in="retry" data-id="recipes-20261223">Try the failed again</, '30 Dec 2026: what failed is a red box with a red button');
  assert.deepStrictEqual((P.host.innerHTML.match(/data-in="(\w+)"/g) || []), ['data-in="see"', 'data-in="retry"', 'data-in="pdf"', 'data-in="copy"', 'data-in="del"']);
  assert.match(P.host.innerHTML, /class="st-wb pri" data-in="pdf" data-id="recipes-20261223">PDF of everything</); assert.strictEqual(P.timers.length, 0);
  P.tap('pdf'); await flush(); P.tap('copy'); await flush();
  assert.deepStrictEqual(P.calls.filter((c) => c.action === 'text'), [{ action: 'text', id: 'job-1' }, { action: 'text', id: 'job-1' }]);
  assert.deepStrictEqual(P.made.map((m) => [m[0], m[1].job.title, m[1].items.length]), [['pdf', '91 recipe videos', 1], ['copy', '91 recipe videos', 1]]);
  P.tap('retry'); await flush(); assert.ok(P.calls.some((c) => c.action === 'retry' && c.id === 'job-1'));
  /* 30 Dec 2026, the owner: "make it so I can delete it". Before this the button said "Hide this card" and only this phone forgot it. */
  assert.match(P.host.innerHTML, /data-in="del"[^>]*>Delete</); P.tap('del'); assert.match(P.host.innerHTML, /data-in="del"[^>]*>Tap again to delete</, 'one tap deletes nothing'); assert.ok(!('lowispike.studio.gone.v1' in P.store));
  P.timers[P.timers.length - 1][0](); assert.match(P.host.innerHTML, /data-in="del"[^>]*>Delete</, 'five seconds later it is an ordinary button again');
  P.tap('del'); P.tap('del'); assert.strictEqual(P.host.innerHTML, ''); assert.strictEqual(P.host.hidden, true);
  assert.ok(JSON.parse(P.store['lowispike.studio.gone.v1'])['recipes-20261223'] > 0); assert.ok(!P.calls.some((c) => c.action === 'remove'), 'the words and the recipes stay');
  assert.ok(require('../account-sync-core.js').synced('lowispike.studio.gone.v1'), 'gone on every device of the account');
  const Q = load({ store: { 'lowispike.studio.gone.v1': P.store['lowispike.studio.gone.v1'] } }); Q.IN.mountCard(Q.host); await flush(); assert.strictEqual(Q.host.innerHTML, '', 'a new phone never sees it again');
});

test('another phone: the list that is already running is found by its first link and its size, so Start is not offered twice', async () => {
  const P = load({ tx: () => Promise.resolve({ ok: true, jobs: [JOB({ id: 'job-9', done: 12 }), { id: 'other', kind: 'channel', source: 'https://www.youtube.com/@x', total: 50, done: 50, failed: 0, status: 'done' }] }) });
  P.IN.mountCard(P.host); await flush();
  assert.match(P.host.innerHTML, /12 of 91 done/); assert.ok(!/data-in="go"/.test(P.host.innerHTML));
  P.tap('go'); await flush(); assert.strictEqual(P.calls.filter((c) => c.action === 'start').length, 0);
});

/* 30 Dec 2026 (DECISIONS.md "the Creator Studio has no AI of its own"): the words come from the person's own assistant, so the queue rests while nobody is
   connected (it says that) or while the assistant has enough to do ("A short break"). Before: "Google's free limit says wait". */
test('the queue\'s break is said; a refused start says why and leaves the button; a missing or broken file shows nothing at all', async () => {
  const soon = new Date(Date.now() + 600000).toISOString();
  const A = load({ tx: () => Promise.resolve({ ok: true, jobs: [JOB({ done: 5 })], wait: { until: soon, kind: 'reset' } }) });
  A.IN.mountCard(A.host); await flush();
  assert.match(A.host.innerHTML, /<small>A short break\. It goes on by itself\.<\/small>/); assert.doesNotMatch(INB, /Google's free limit/); assert.match(INB, /w\.kind === 'connect' && window\.StudioHelper \? window\.StudioHelper\.why\('connect_first'\)/, 'nobody connected: said as that'); assert.match(A.host.innerHTML, /<div class="vw-bar">/);
  const B = load({ tx: (b) => (b.action === 'start' ? Promise.reject(new Error('owner_only')) : Promise.resolve({ ok: true, jobs: [] })) });
  B.IN.mountCard(B.host); await flush(); B.tap('go'); await flush();
  assert.deepStrictEqual(B.toasts, ['This is only open for the app owner for now.']); assert.match(B.host.innerHTML, /data-in="go"[^>]*>Start</); assert.ok(!('lowi.studio.inbox.v1' in B.store));
  for (const o of [{ noFile: true }, { lists: { not: 'a list' } }, { lists: [{ id: 'bad id!', links: ['https://vm.tiktok.com/a/'] }, { id: 'x', links: ['javascript:alert(1)', 'http://plain.example/v'] }] }]) {
    const C = load(o); C.IN.mountCard(C.host); await flush();
    assert.strictEqual(C.host.innerHTML, ''); assert.strictEqual(C.host.hidden, true); assert.ok(!C.calls.some((c) => c.action), 'the queue is not even asked');
  }
});

test('only clean lists reach the page: plain ids, https links once each, at most 500, the name in the person\'s language', () => {
  const P = load({ lang: 'es' }), many = []; for (let i = 0; i < 620; i++) many.push('https://vm.tiktok.com/v' + i + '/');
  const out = P.IN._clean([{ id: 'a', title: { en: 'English', es: 'Español' }, how: 'full', links: ['https://vm.tiktok.com/1/', 'https://vm.tiktok.com/1/', ' https://vm.tiktok.com/2/ ', 'ftp://x/y', 'https://a b/'] },
    { id: 'a', links: ['https://vm.tiktok.com/3/'] }, { id: 'b', how: 'video', links: many }, { id: 'c', links: [] }, null, 'x']);
  assert.deepStrictEqual(J(out.map((l) => [l.id, l.title, l.how, l.links.length])), [['a', 'Español', 'full', 2], ['b', '500 videos', '', 500]]);
  for (const k of Object.keys(P.IN._T)) assert.strictEqual(P.IN._T[k].length, 3, k + ' in en, de and es');
});

test('the Download tab gives the card its place, for the owner only, and the script loads before the tab', () => {
  assert.match(HOME, /var INB = W\.StudioInbox, inOn = !!\(own && INB && INB\.mountCard\);/);
  /* 29 Dec 2026, night (the bento box, tests/bento-20261229.test.cjs): after the tiles for a link, before the creators. Before: first. */
  assert.match(HOME, /if \(inOn\) h \+= '<div class="st-dl-inb"><\/div>'; if \(crOn\) h \+= [^\n]*\n    var c = DLH\.querySelector\('\.st-dl-c'\);/);
  assert.match(HOME, /if \(inOn\) INB\.mountCard\(c\.querySelector\('\.st-dl-inb'\)\);/);
  const at = (x) => SH.indexOf('<script src="' + x);
  assert.ok(at('inbox.js?v=') > at('video-words.js?v=') && at('inbox.js?v=') > at('creators.js?v=') && at('inbox.js?v=') < at('home.js?v='));
  assert.ok(Number(/<script src="home\.js\?v=(\d+)"/.exec(SH)[1]) >= 12);
  assert.ok(!/\bfetch\(|S\.tx\(\{action: 'start'/.test(INB.split('function start(l)')[0].split('function loadLists()')[0]), 'nothing above the loaders talks to a server');
  assert.strictEqual((INB.match(/action: 'start'/g) || []).length, 1, 'one place starts a list: the tap');
});

/* ---------- the server: how:"full" ---------- */
function world(o) {
  o = o || {};
  const SB = 'https://fixture.supabase.test', log = { gem: [], web: [], bg: [] };
  /* 30 Dec 2026: the owner's own assistant writes the words down; log.gem holds the tasks it got. o.gem: the words, or {why}. Before: Gemini's requests. */
  /* 30 Dec 2026, evening (DECISIONS.md "instant things: the app's own AI again"): the app's own AI listens first (ask.quick), the assistant when it cannot. o.noKey: a server without the app's key, only the assistant. */
  const own = ownAi((ask) => { log.gem.push(ask); const a = o.gem ? o.gem(ask) : 'SPOKEN:\n-\nON SCREEN:\n4 pointed peppers\n300 g turkey mince\nSHOWN:\n1. Peppers are halved.\n2. Mince is browned.'; return a.why || a.http || a.finish || a.cut ? a : { text: a }; }, { on: !o.alone, later: !!o.later });
  const tables = { tx_jobs: [], tx_items: [], tx_cfg: [{ id: 1, tick: 'tick-fixture', busy_until: '2000-01-01T00:00:00.000Z', wait_until: null, wait_kind: null }] };
  const cond = (col, expr) => {
    const i = expr.indexOf('.'), op = expr.slice(0, i), v = expr.slice(i + 1);
    if (op === 'eq') return (r) => String(r[col]) === v; if (op === 'neq') return (r) => String(r[col]) !== v;
    if (op === 'gt') return (r) => Number(r[col]) > Number(v); if (op === 'lt') return (r) => String(r[col]) < v;
    if (op === 'not') { const f = cond(col, v); return (r) => !f(r); }
    if (op === 'in') { const set = new Set(v.replace(/^\(|\)$/g, '').split(',').map((x) => x.replace(/^"|"$/g, ''))); return (r) => set.has(String(r[col])); }
    throw new Error('world db: ' + op);
  };
  function rest(method, pq, body) {
    const q = pq.indexOf('?'), table = q < 0 ? pq : pq.slice(0, q), all = tables[table] || (tables[table] = []), conds = []; let limit = Infinity, offset = 0, byTries = false;
    (q < 0 ? '' : pq.slice(q + 1)).split('&').filter(Boolean).forEach((kv) => {
      const i = kv.indexOf('='), k = kv.slice(0, i), v = decodeURIComponent(kv.slice(i + 1));
      if (k === 'order') { byTries = /^tries/.test(v); return; } if (k === 'select' || k === 'on_conflict') return; if (k === 'limit') { limit = Number(v); return; } if (k === 'offset') { offset = Number(v); return; }
      if (k === 'or') { const cs = v.replace(/^\(|\)$/g, '').split(',').map((x) => { const d = x.indexOf('.'); return cond(x.slice(0, d), x.slice(d + 1)); }); conds.push((r) => cs.some((c) => c(r))); return; }
      conds.push(cond(k, v));
    });
    const hit = (r) => conds.every((c) => c(r));
    if (method === 'GET') { let rs = all.filter(hit); if (table === 'tx_items') rs = rs.slice().sort((a, b) => (a.job < b.job ? -1 : a.job > b.job ? 1 : (byTries ? (a.tries || 0) - (b.tries || 0) : 0) || a.pos - b.pos)); return { status: 200, body: J(rs.slice(offset, offset + limit)) }; }
    if (method === 'PATCH') { const rs = all.filter(hit); rs.forEach((r) => Object.assign(r, body)); return { status: 200, body: J(rs) }; }
    if (method === 'DELETE') { tables[table] = all.filter((r) => !hit(r)); return { status: 200, body: [] }; }
    const rows = Array.isArray(body) ? body : [body];
    /* the real database refuses one insert whose rows carry different keys */
    if (rows.length > 1 && new Set(rows.map((b) => Object.keys(b).sort().join(','))).size > 1) return { status: 400, body: { code: 'PGRST102', message: 'All object keys must match' } };
    const ins = rows.map((b) => { const row = Object.assign(table === 'tx_jobs' ? { id: '00000000-0000-4000-8000-0000000009' + String(10 + all.length), total: 0, done: 0, failed: 0, note: '', what: 'long', cursor: null, created_at: new Date().toISOString() } : table === 'tx_items' ? { id: 9000 + all.length, title: '', secs: null, status: 'pending', how: '', text: '', next_at: 0, step: 300, tries: 0, error: '', vid: '' } : {}, b); all.push(row); return row; });
    return { status: 201, body: J(ins) };
  }
  const res = (status, body, headers) => new Response(typeof body === 'string' || body instanceof Uint8Array ? body : JSON.stringify(body), { status, headers: headers || { 'content-type': 'application/json' } });
  const page = (h, desc, src) => '<html><script id="__UNIVERSAL_DATA_FOR_REHYDRATION__" type="application/json">' + JSON.stringify({ __DEFAULT_SCOPE__: { 'webapp.video-detail': { itemInfo: { itemStruct: { author: { uniqueId: h }, desc, video: { playAddr: src } } } } } }) + '</script></html>';
  async function fetchX(url, init) {
    init = init || {}; const mine = await own.route(url, init); if (mine) return mine; const u = String(url), h = init.headers || {}, auth = h.Authorization || h.authorization || '';
    const body = typeof init.body === 'string' ? JSON.parse(init.body) : init.body;
    if (u.startsWith(SB + '/auth/v1/user')) return auth === 'Bearer own' ? res(200, { id: '00000000-0000-4000-8000-000000000001' }) : res(401, {});
    if (u.startsWith(SB + '/rest/v1/rpc/is_app_owner')) return res(200, auth === 'Bearer own');
    if (u.startsWith(SB + '/rest/v1/')) {
      /* the real database refuses half an emoji (tools: checked on Postgres 23 Dec 2026, "invalid input syntax for type json") */
      if (/\\ud[89ab][0-9a-f]{2}(?!\\ud[c-f])/.test(String(init.body || ''))) return res(400, { message: 'invalid input syntax for type json' });
      const r = rest(init.method || 'GET', u.slice((SB + '/rest/v1/').length), body); return res(r.status, r.body); }
    if (u.startsWith(SB + '/functions/v1/tx')) return res(200, { ok: true });
    /* the owner's asks are rows too: the function takes a failed one away so that the next try asks anew */
    assert.ok(!/generativelanguage/.test(u), 'the pretend Google answers these');
    log.web.push(u); if (o.web) { const w = await o.web(u, init, { res, page }); if (w) return w; }
    if (/^https:\/\/vm\.tiktok\.com\/full1\//.test(u)) return res(200, page('sunny.kitchen.demo', 'Stuffed peppers 🌶️ Recipe: 4 peppers, 300 g mince, bake 25 min #lowcarb', 'https://v16.tiktokcdn.test/a.mp4'), { 'content-type': 'text/html', 'set-cookie': 'tt=1; Path=/' });
    if (/^https:\/\/vm\.tiktok\.com\/nofile\//.test(u)) return res(200, page('sunny.kitchen.demo', 'Only the caption can be read here', ''), { 'content-type': 'text/html' });
    if (/^https:\/\/vm\.tiktok\.com\/plain\//.test(u)) return res(200, page('quiet.cook.demo', 'A caption the plain route never keeps', 'https://v16.tiktokcdn.test/b.mp4'), { 'content-type': 'text/html' });
    if (/^https:\/\/v16\.tiktokcdn\.test\//.test(u)) return res(206, new Uint8Array([1, 2, 3, 4, 5, 6, 7, 8]), { 'content-type': 'video/mp4' });
    throw new Error('world: no network for ' + u);
  }
  let handler = null;
  const env = { SUPABASE_URL: SB, SUPABASE_SERVICE_ROLE_KEY: 'service-role-fixture', SUPABASE_ANON_KEY: 'anon-fixture', GEMINI_API_KEY: o.noKey ? '' : 'ai-key-fixture' };
  const ctx = { Deno: { env: { get: (k) => env[k] }, serve: (fn) => { handler = fn; } }, fetch: fetchX, Response, Request, Headers, URL, URLSearchParams, AbortSignal: o.AbortSignal || AbortSignal, TextEncoder, TextDecoder, Intl, console: { error() { }, log() { } }, setTimeout, clearTimeout,
    crypto: require('node:crypto').webcrypto, btoa, atob, EdgeRuntime: { waitUntil: (p) => { log.bg.push(p); } }, Uint8Array, Date, JSON, Math, Promise, Set, Map, Array, Object, String, Number, RegExp, Error };
  ctx.globalThis = ctx;
  vm.runInNewContext(edgeSource('supabase/functions/tx/index.ts'), ctx);
  const call = async (token, body, headers) => {
    const r = await handler(new Request(SB + '/functions/v1/tx', { method: 'POST', headers: Object.assign({ 'content-type': 'application/json', origin: 'https://lowispike.com' }, token ? { authorization: 'Bearer ' + token } : {}, headers || {}), body: JSON.stringify(body) }));
    const bg = log.bg.splice(0); await Promise.all(bg);
    return { status: r.status, j: await r.json() };
  };
  /* 30 Dec 2026: rounds are a minute apart in real life; two within the same millisecond would find the queue still busy (busy_until < now), so the clock moves on first */
  const tick = async () => { const t = Date.now(); while (Date.now() - t < 2) await new Promise((r) => setTimeout(r, 1)); return call('', { action: 'tick' }, { 'x-tick': 'tick-fixture' }); };
  return { tables, log, call, tick, own };
}

test('server: a how:"full" list keeps the caption, what is said, the text on screen and what is shown; without the file the caption alone', async () => {
  const P = world();
  const r = await P.call('own', { action: 'start', text: 'https://vm.tiktok.com/full1/\nhttps://vm.tiktok.com/nofile/', want: 0, how: 'full' });
  assert.deepStrictEqual([r.status, r.j.jobs.length, r.j.how], [200, 1, 'full']);
  assert.deepStrictEqual(P.tables.tx_items.map((i) => [i.pos, i.platform, i.how, i.status]), [[1, 'tiktok', 'full', 'pending'], [2, 'tiktok', 'full', 'pending']]);
  for (let i = 0; i < 6 && P.tables.tx_items.some((x) => x.status === 'pending'); i++) assert.strictEqual((await P.tick()).status, 200);
  const [a, b] = P.tables.tx_items;
  assert.deepStrictEqual([a.status, a.how, a.error], ['done', 'spoken', '']);
  assert.strictEqual(a.text, 'CAPTION:\nStuffed peppers 🌶️ Recipe: 4 peppers, 300 g mince, bake 25 min #lowcarb\n\nSPOKEN:\n-\nON SCREEN:\n4 pointed peppers\n300 g turkey mince\nSHOWN:\n1. Peppers are halved.\n2. Mince is browned.');
  assert.strictEqual(a.title, '@sunny.kitchen.demo: Stuffed peppers 🌶️ Recipe: 4 peppers, 300 g mince, bake 25 min #lowcarb', 'the name the creators are filed by');
  assert.deepStrictEqual([b.status, b.how, b.text], ['done', 'caption', 'Only the caption can be read here']); assert.match(b.error, /^TikTok did not share the video, so this is the caption only/);
  /* 30 Dec 2026, evening (DECISIONS.md "instant things: the app's own AI again"): the app's own AI was asked once, for the three parts, with the video file, and the owner's queue costs nobody's share. Before (since that noon): the assistant. */
  assert.strictEqual(P.log.gem.length, 1);
  const ask = P.log.gem[0]; assert.deepStrictEqual([ask.quick, ask.files.length, ask.files[0].mime, Buffer.from(ask.files[0].b64, 'base64').length, ask.key, P.own.takes.length, P.own.asks.length], [true, 1, 'video/mp4', 8, 'ai-key-fixture', 0, 0]);
  assert.match(ask.prompt, /^Watch this short video and write down three things\./); for (const hd of ['SPOKEN:', 'ON SCREEN:', 'SHOWN:']) assert.ok(ask.prompt.includes('\n' + hd + '\n'), hd);
  assert.match(ask.prompt, /Do not translate, do not summarise and do not add anything that is not in the video/);
  const job = P.tables.tx_jobs[0]; assert.deepStrictEqual([job.status, job.done, job.failed, job.total, job.kind, job.source], ['done', 2, 0, 2, 'links', 'https://vm.tiktok.com/full1/']);
});

test('server: every other job is written down exactly as before (the spoken words only), a mixed full list still goes in as one insert, and only the owner starts one', async () => {
  const P = world({ gem: () => 'Hello and welcome.' });
  assert.strictEqual((await P.call('own', { action: 'start', text: 'https://vm.tiktok.com/plain/', want: 0 })).status, 200);
  assert.deepStrictEqual(P.tables.tx_items.map((i) => i.how), ['']);
  for (let i = 0; i < 4 && P.tables.tx_items.some((x) => x.status === 'pending'); i++) await P.tick();
  assert.deepStrictEqual([P.tables.tx_items[0].status, P.tables.tx_items[0].how, P.tables.tx_items[0].text], ['done', 'spoken', 'Hello and welcome.']);
  assert.match(P.log.gem[0].prompt, /^Write down every word that is spoken in this video, exactly as said, in the video's own language\. Do not translate/);
  const Q = world();
  const r = await Q.call('own', { action: 'start', text: 'https://vm.tiktok.com/full1/ https://www.youtube.com/watch?v=abcdefghijk', want: 0, how: 'full' });
  assert.strictEqual(r.status, 200, 'the rows of one insert carry the same keys');
  assert.deepStrictEqual(Q.tables.tx_items.map((i) => [i.platform, i.how]), [['tiktok', 'full'], ['youtube', '']]);
  assert.strictEqual((await Q.call('mem', { action: 'start', text: 'https://vm.tiktok.com/full1/', how: 'full' })).status, 403);
  assert.strictEqual((await Q.call('', { action: 'start', text: 'https://vm.tiktok.com/full1/', how: 'full' })).status, 403);
});

test('server: the page that is fetched is the link that was sent, and page and file each have a time limit (23 Dec evening, test changed, why: the owner\'s queue was stuck)', () => {
  assert.match(TX, /let r = await fetch\(link, \{ signal: AbortSignal\.timeout\(PAGE_MS\), headers: \{ "User-Agent": UA, "Accept-Language": "en" \}, redirect: "follow" \}\);/);
  assert.match(TX, /const b = await fileB64\(src, \{ Referer: "https:\/\/www\.tiktok\.com\/", Cookie: cookies \}\)\.catch\(\(\) => null\);/);
  assert.match(TX, /const r = await fetch\(src, \{ signal: AbortSignal\.timeout\(FILE_MS\), headers:/);
  assert.match(TX, /const desc = clip\(it\?\.desc \|\| "", 4000\);/);
  assert.match(TX, /const owner = await ownerId\(req\); if \(!owner\) return out\(req, 403, \{ error: "owner_only" \}\);/);
});

/* ---------- 23 Dec 2026, evening: the queue stood still at 32 of 91 ("Let me be able to click in and see which video it's been stuck at.
   So maybe I can cancel so it just continues the other rest. Or I can retry.") ---------- */
const run = async (P, n) => { for (let i = 0; i < (n || 8) && P.tables.tx_items.some((x) => x.status === 'pending'); i++) await P.tick(); };
const V = (n) => 'https://vm.tiktok.com/full1/' + n + '/';

test('server: a caption cut in the middle of an emoji is repaired before it is saved, so it no longer stops the whole list', async () => {
  const handle = 'a', long = 'x'.repeat(295) + '\u{1F336} hot';   /* "@a: " + 295 = 299: the cut at 300 falls inside the emoji */
  const P = world({ web: (u, i, h) => (u === V(1) ? h.res(200, h.page(handle, long, 'https://v16.tiktokcdn.test/a.mp4'), { 'content-type': 'text/html' }) : null) });
  await P.call('own', { action: 'start', text: V(1) + ' ' + V(2), want: 0, how: 'full' }); await run(P, 2);
  assert.deepStrictEqual(P.tables.tx_items.map((i) => i.status), ['done', 'done']);
  assert.strictEqual(P.tables.tx_items[0].title, '@a: ' + 'x'.repeat(295)); assert.ok(P.tables.tx_items[0].text.includes('\u{1F336} hot'), 'the whole caption keeps its emoji');
});

test('server: a video that breaks the run costs only itself: it goes behind the others and is left out after 4 tries', async () => {
  const P = world();
  await P.call('own', { action: 'start', text: V(1) + ' ' + V(2) + ' ' + V(3), want: 0, how: 'full' });
  /* the run died three times on video 1 (the server was stopped), nothing else was saved: the try was counted before the work */
  P.tables.tx_items[0].tries = 4; await run(P, 2);
  assert.deepStrictEqual(P.tables.tx_items.map((i) => i.status), ['failed', 'done', 'done']); assert.match(P.tables.tx_items[0].error, /stopped the server 4 times/);
  const j = P.tables.tx_jobs[0]; assert.deepStrictEqual([j.status, j.done, j.failed], ['done', 2, 1]);
  assert.ok(TX.indexOf('it.tries++; await patchItem') < TX.indexOf('r = await step(it, job)'), 'counted first');
});

test('server: a TikTok page that never answers is given up by the time limit, the others are done first, and waiting for the assistant costs no try', async () => {
  const P = world({ AbortSignal: { timeout: () => { const c = new AbortController(); setTimeout(() => c.abort(), 25); return c.signal; } }, web: (u, i) => (u === V(1) ? new Promise((_r, no) => i.signal.addEventListener('abort', () => no(new Error('timeout')))) : null) });
  await P.call('own', { action: 'start', text: V(1) + ' ' + V(2), want: 0, how: 'full' }); await run(P, 6);
  assert.deepStrictEqual(P.tables.tx_items.map((i) => [i.status, i.tries]), [['failed', 4], ['done', 1]]);
  assert.match(TX, /if \(r !== "ok"\) \{ await patchItem\(it\.id, \{ tries: it\.tries - 1 \}\); out4\.push\(it\.id\); \}/);
  /* run, 30 Dec 2026, on a server where only the assistant is there: it answers later: the first look hands the videos over and takes no try, the next one brings the words home without
     fetching the videos again; nobody connected: the queue rests, says so, and nothing is lost */
  const Q = world({ later: true, noKey: true }); await Q.call('own', { action: 'start', text: V(1) + ' ' + V(2), want: 0, how: 'full' }); await Q.tick();
  assert.deepStrictEqual(Q.tables.tx_items.map((i) => [i.status, i.tries]), [['pending', 0], ['pending', 0]]); assert.strictEqual(Q.log.gem.length, 2, 'both are out at once'); const web = Q.log.web.length;
  await run(Q, 2); assert.deepStrictEqual(Q.tables.tx_items.map((i) => i.status), ['done', 'done']); assert.strictEqual(Q.log.gem.length, 2, 'asked once each'); assert.strictEqual(Q.log.web.length, web, 'and fetched once each');
  assert.match(Q.tables.tx_items[0].text, /^CAPTION:\nStuffed peppers/, 'the caption waited with the job');
  const N = world({ alone: true, noKey: true }); await N.call('own', { action: 'start', text: V(1), want: 0, how: 'full' }); await N.tick();
  assert.deepStrictEqual([N.tables.tx_items[0].status, N.tables.tx_items[0].tries, N.tables.tx_cfg[0].wait_kind], ['pending', 0, 'retry'], '30 Dec 2026, evening (DECISIONS.md "instant things: the app\'s own AI again"): it comes back by itself, before: "connect"'); assert.ok(Date.parse(N.tables.tx_cfg[0].wait_until) - Date.now() < 125000, 'it looks again within two minutes');
});

test('server: the owner sees every video of a list and can leave one out or try it again; nobody else can', async () => {
  const P = world(); await P.call('own', { action: 'start', text: V(1) + ' ' + V(2) + ' https://vm.tiktok.com/nofile/', want: 0, how: 'full' });
  const id = P.tables.tx_jobs[0].id, items = async () => (await P.call('own', { action: 'items', id })).j;
  let r = await items(); assert.deepStrictEqual([r.now, r.items.length, r.items[0].url, r.items[0].status], [0, 3, V(1), 'pending']); assert.ok(!('updated_at' in r.items[0])); assert.match(TX, /&select=pos,platform,url,title,status,how,tries,error,updated_at"\)/, 'the texts are not sent along');
  P.tables.tx_cfg[0].busy_until = new Date(Date.now() + 60000).toISOString(); P.tables.tx_items[1].tries = 1; assert.strictEqual((await items()).now, 2, 'the one being worked on');
  P.tables.tx_cfg[0].busy_until = '2000-01-01T00:00:00.000Z';
  assert.strictEqual((await P.call('own', { action: 'skip', id, url: V(1) })).status, 200); assert.strictEqual(P.tables.tx_jobs[0].failed, 1); await run(P);
  r = await items(); assert.deepStrictEqual(r.items.map((x) => [x.status, x.how, x.error.slice(0, 7)]), [['failed', 'full', 'skipped'], ['done', 'spoken', ''], ['done', 'caption', 'TikTok ']]);
  assert.strictEqual((await P.call('own', { action: 'skip', id, url: V(2) })).status, 409, 'a finished one stays');
  assert.strictEqual((await P.call('own', { action: 'retry', id, url: V(1) })).status, 200); assert.strictEqual(P.tables.tx_jobs[0].status, 'working'); await run(P);
  assert.strictEqual(P.tables.tx_items[0].status, 'done');
  assert.strictEqual((await P.call('own', { action: 'retry', id, url: 'https://vm.tiktok.com/nofile/' })).status, 200); assert.deepStrictEqual([P.tables.tx_items[2].status, P.tables.tx_items[2].how, P.tables.tx_items[2].text], ['pending', 'full', '']);
  assert.strictEqual((await P.call('own', { action: 'skip', id, url: 'https://vm.tiktok.com/other/' })).status, 404);
  for (const a of ['items', 'skip', 'retry']) assert.strictEqual((await P.call('mem', { action: a, id, url: V(1) })).status, 403);
});

test('a tap on the card opens every video with its state in plain words; Skip and Try again act on that one video', async () => {
  const items = [{ pos: 1, url: V(1), title: '@cook.demo: Soup', status: 'done', how: 'spoken', tries: 1, error: '' }, { pos: 2, url: V(2), title: '', status: 'pending', how: 'full', tries: 2, error: 'x' },
    { pos: 3, url: V(3), title: '', status: 'failed', how: 'full', tries: 4, error: 'TikTok did not share this video.' }, { pos: 4, url: V(4), title: '<b>x</b>', status: 'pending', how: 'full', tries: 0, error: '' }, { pos: 5, url: V(5), title: '@cook.demo: Pie', status: 'done', how: 'caption', tries: 1, error: 'TikTok did not share the video, so this is the caption only' }];
  let status = 'working';
  const P = load({ lang: 'de', tx: (b) => Promise.resolve(b.action === 'items' ? { ok: true, status, now: 2, items } : { ok: true, jobs: [JOB({ done: 2, failed: 1 })] }) });
  let row = null, opts = null; const box = { innerHTML: '', addEventListener: (k, f) => { row = f; } };
  P.W.StudioPages = { push: (id, o) => { opts = o; o.render({ querySelector: () => box }); } };
  P.IN.mountCard(P.host); await flush(); assert.match(P.host.innerHTML, /<button type="button" class="st-dc-h in-open" data-in="see"[\s\S]*Alle Videos ansehen/);
  P.tap('see'); await flush();
  assert.strictEqual(opts.title, '91 Rezept-Videos'); assert.deepStrictEqual(P.calls.filter((c) => c.action === 'items'), [{ action: 'items', id: 'job-1' }]);
  const h = box.innerHTML; assert.deepStrictEqual([...h.matchAll(/<h2>([^<]+)/g)].map((m) => m[1].trim()), ['Jetzt in Arbeit', 'Hat nicht geklappt', 'Wartet', 'Fertig']);
  assert.match(h, /<b>Video 2<\/b><small>2 Mal versucht<\/small>/); assert.match(h, /Die Seite hat dieses Video nicht geteilt\./); assert.match(h, /<b>Soup<\/b><small>@cook\.demo<\/small>/); assert.match(h, /@cook\.demo · Nur die Beschreibung wurde gespeichert\./);
  assert.ok(h.includes('&lt;b&gt;x') && !h.includes('<b><b>x')); assert.deepStrictEqual([...h.matchAll(/data-iv="(\w+)" data-u="[^"]*\/(\d)\//g)].map((m) => m[1] + m[2]), ['skip2', 'one3', 'skip4', 'one5']);
  const hit = (k, u) => row({ target: { closest: () => ({ disabled: false, getAttribute: (a) => (a === 'data-iv' ? k : u) }) } });
  hit('skip', V(2)); assert.match(box.innerHTML, /data-u="[^"]*\/2\/"[^>]* disabled/, 'no second tap while it is sent'); await flush(); hit('one', V(3)); await flush();
  assert.deepStrictEqual(P.calls.filter((c) => c.action === 'skip' || c.action === 'retry'), [{ action: 'skip', id: 'job-1', url: V(2) }, { action: 'retry', id: 'job-1', url: V(3) }]);
  opts.onClose(); const n = P.calls.filter((c) => c.action === 'items').length; for (const [f] of P.timers.slice()) f(); await flush(); assert.strictEqual(P.calls.filter((c) => c.action === 'items').length, n, 'closed: it stops asking');
});

test('31 Dec 2026: the 91 videos are recipes now, so their card is gone on every phone; their links stay in the file', async () => {
  assert.strictEqual(DONE[0].done, true); assert.strictEqual(DONE[0].links.length, 91); const P = load({ lists: DONE, tx: () => Promise.resolve({ ok: true, jobs: [] }) });
  P.IN.mountCard(P.host); await flush(); assert.strictEqual(P.host.innerHTML, ''); assert.ok(!P.calls.some((c) => c.action === 'start'));
});
