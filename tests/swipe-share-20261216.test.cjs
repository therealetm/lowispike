/* 16 Dec 2026 (owner: "I could have also copied the link, put it into our app. It then gives us the text, which then is saved so it
   knows what's good ... I can easily translate it into German and also remix it so it sounds something like how I write stuff ... you
   click on share and then there's a shortcut to the app"): share a video into the Studio, or Paste link, and it lands in the Swipe file
   with its words; translate and In my words on the card. studio/swipe-share.js, studio/index.html, studio/accounts.js, both manifests,
   supabase/functions/studio-ai (remix, views; not deployed). */
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path'), vm = require('vm');
const R = (f) => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const SS = R('studio/swipe-share.js');
const LINK = 'https://www.tiktok.com/@sunny.kitchen.demo/video/7400000000000000001';
const J = (x) => JSON.parse(JSON.stringify(x));
const flush = async () => { for (let i = 0; i < 8; i++) await new Promise((r) => setImmediate(r)); };

function load(o) {
  o = o || {};
  const calls = [], toasts = [], opened = [], saved = [], patched = [], replaced = [];
  const listeners = {};
  const el = () => ({ innerHTML: '', style: {}, className: '', children: [], setAttribute() {}, appendChild(c) { this.children.push(c); c.parentNode = this; }, querySelector: () => null, querySelectorAll: () => [] });
  const doc = { addEventListener: (k, f) => { (listeners[k] = listeners[k] || []).push(f); }, getElementById: () => null, querySelector: () => null, querySelectorAll: () => [], createElement: el, head: el(), body: el() };
  const store = Object.assign({}, o.store || {});
  const ls = { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: (k) => { delete store[k]; } };
  const S = {
    L: o.lang || 'en', esc: (x) => String(x == null ? '' : x).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])),
    toast: (m) => toasts.push(m), sw: () => (o.sw || []).concat(saved), render() {}, rebuild() {}, openSwipe() { calls.push('openSwipe'); }, closeView() {}, setQ: (q) => calls.push('q:' + q),
    byLink: (u) => (o.have && u === o.have.link ? o.have : null), openCard: (id) => opened.push(id), ready: () => Promise.resolve(),
    shareAdd: (c) => { saved.push(c); return Promise.resolve(c); }, sharePatch: (id, p) => { patched.push([id, p]); return Promise.resolve(); },
    ai: (b) => { calls.push(b); return o.ai ? o.ai(b) : Promise.resolve({ ok: true, caption: 'cap #fyp', author: 'Sunny Kitchen', handle: 'sunny.kitchen.demo', thumb: 'https://x/c.jpg', transcript: 'said words', onscreen: 'POV: line one\nline two', transcribed: true, views: 2400000 }); },
    ai1: (b) => { calls.push(Object.assign({ probe: 1 }, b)); return o.probe ? o.probe(b) : Promise.reject(Object.assign(new Error('bad_request'))); },
    copy: () => Promise.resolve(true)
  };
  const loc = { search: o.search || '', href: 'https://x/studio/' + (o.search || ''), pathname: '/studio/', hash: '' };
  const win = { STUDIO: S, location: loc, navigator: o.nav || {}, localStorage: ls, document: doc };
  win.window = win;
  const ctx = vm.createContext(Object.assign(win, { console, JSON, Date, Math, Promise, Object, Array, String, Number, URLSearchParams, setTimeout: (f, ms) => (ms > 1000 ? 0 : setTimeout(f, 0)), clearTimeout, history: { replaceState: (a, b, u) => replaced.push(u) }, localStorage: ls, navigator: o.nav || {} }));
  vm.runInContext(SS, ctx);
  return { W: win, S, calls, toasts, opened, saved, patched, replaced, store, listeners };
}

// 20 Dec 2026: the app's own share target now posts to For You (share-in/, tests/share-in-20261220.test.cjs);
// the Studio's own manifest still lands in the Swipe file, and share-in/ links on to it.
test('share_target in the Studio manifest and the main manifest: GET, title / text / url; the Studio lands in the Studio, the app on share-in/', () => {
  const sm = JSON.parse(R('studio/manifest.webmanifest')), mm = JSON.parse(R('manifest.webmanifest'));
  for (const [m, action] of [[sm, './'], [mm, 'share-in/']]) {
    assert.ok(m.share_target, 'share_target');
    assert.strictEqual(m.share_target.method, 'GET');
    assert.strictEqual(m.share_target.action, action);
    assert.deepStrictEqual(m.share_target.params, { title: 'title', text: 'text', url: 'url' });
  }
  assert.strictEqual(new URL(sm.share_target.action, 'https://x/app/studio/').pathname, '/app/studio/', 'the Studio lands on the Studio page');
  assert.match(R('share-in/index.html'), /\.\.\/studio\/\?url=/, 'the page the app lands on still offers the Swipe file');
  const h = R('studio/index.html');
  assert.match(h, /<script src="swipe-share\.js\?v=\d+"><\/script>/, 'the Studio page loads the handler');
  const at = (x) => h.indexOf('<script src="' + x); assert.ok(at('swipe-share.js') > at('video-words.js') && at('swipe-share.js') > at('accounts.js') && at('swipe-share.js') < at('cam.js?v='), 'after the words reader and the accounts, before the camera');
  assert.match(R('studio/cam.js'), /if \(!OLD_ROUTE && \/\[\?&\]\(url\|text\|title\)=\/\.test\(W\.location\.search \|\| ''\)\) OLD_ROUTE = true;/, 'a shared link opens the Swipe file, not the camera');
  assert.match(SS, /iPhone has no share target for web apps/, 'the limit is written down');
});

test('a shared link (inside text) runs the whole flow at once: words, a saved card, the card opens, the address is cleaned', async () => {
  const r = load({ search: '?title=&text=' + encodeURIComponent('look ' + LINK + ' 😂') + '&url=' });
  await flush();
  const w = r.calls.filter((c) => c && c.action === 'words');
  assert.strictEqual(w.length, 1); assert.strictEqual(w[0].link, LINK);
  assert.ok(r.calls.includes('openSwipe'), 'the Swipe file is opened');
  assert.strictEqual(r.saved.length, 1);
  const c = r.saved[0];
  assert.strictEqual(c.src, 'share'); assert.strictEqual(c.link, LINK); assert.strictEqual(c.handle, '@sunny.kitchen.demo');
  assert.strictEqual(c.creator, 'Sunny Kitchen @sunny.kitchen.demo'); assert.strictEqual(c.views, 2400000);
  assert.strictEqual(c.onscreen, 'POV: line one\nline two'); assert.strictEqual(c.transcript, 'said words'); assert.strictEqual(c.caption, 'cap #fyp');
  assert.strictEqual(c.thumb, 'https://x/c.jpg'); assert.ok(c.ts > 0); assert.strictEqual(c.hook, 'POV: line one');
  assert.deepStrictEqual(r.opened, [c.id]); assert.ok(r.toasts.includes('Saved in your Swipe file'));
  assert.ok(r.replaced.some((u) => u === '/studio/'), 'the share words leave the address');
});

test('no link in what was shared: a plain sentence, no call', async () => {
  const r = load({ search: '?text=' + encodeURIComponent('hello there') });
  await flush();
  assert.strictEqual(r.calls.filter((c) => c && c.action === 'words').length, 0); assert.strictEqual(r.saved.length, 0);
});

test('the same link twice: no second card, "Already in your Swipe file", the card that is there opens', async () => {
  const have = { id: 'VOLD', link: LINK };
  const r = load({ have });
  await r.W.StudioShare.run('see ' + LINK, 'paste');
  assert.strictEqual(r.calls.filter((c) => c && c.action === 'words').length, 0); assert.strictEqual(r.saved.length, 0);
  assert.deepStrictEqual(r.opened, ['VOLD']); assert.deepStrictEqual(r.toasts, ['Already in your Swipe file']);
  assert.match(R('studio/index.html'), /function byLink\(u\) \{ var l = clipLink\(u\);/, 'the same video by its link, query and slash ignored');
});

test('Paste link: one big button; the clipboard is read inside the tap and the flow runs; nothing usable opens the paste box', async () => {
  let read = 0;
  const r = load({ nav: { clipboard: { readText: () => { read++; return Promise.resolve('copied: ' + LINK + '?is_from_webapp=1'); } } } });
  const top = { parentNode: null }, parent = { kids: [], querySelector: () => null, insertBefore(n) { this.kids.push(n); n.parentNode = this; } };
  top.parentNode = parent;
  r.W.StudioShare.mount(top);
  assert.strictEqual(parent.kids.length, 1); assert.match(parent.kids[0].innerHTML, /class="ld-btn ld-btn--primary ld-btn--block ss-paste" data-ss="paste"/); assert.match(parent.kids[0].innerHTML, />Paste link</);
  const click = r.listeners.click[0];
  click({ target: { closest: () => ({ getAttribute: () => 'paste', disabled: false }) } });
  assert.strictEqual(read, 1, 'readText is called in the tap itself');
  await flush();
  assert.strictEqual(r.saved.length, 1); assert.strictEqual(r.saved[0].link, LINK + '?is_from_webapp=1');
  assert.match(SS, /navigator\.clipboard/); assert.match(SS, /cb\.readText\(\)/);
  const r2 = load({ nav: { clipboard: { readText: () => Promise.resolve('no link here') } } });
  await r2.W.StudioShare.paste();
  assert.strictEqual(r2.saved.length, 0);
  const h = R('studio/index.html');
  assert.match(h, /if \(TAB === 'swipe' && window\.StudioShare\) StudioShare\.mount\(top\);/, 'on the Swipe file page');
  assert.match(h, /if \(window\.StudioShare\) StudioShare\.mount\(top\);/, 'and in the Swipe file tab of the third tab');
});

test('the card: All videos from the creator, In English / German / Spanish, Copy; a translation is kept on the card', async () => {
  const card = { id: 'V1', src: 'share', link: LINK, creator: 'Sunny Kitchen @sunny.kitchen.demo', handle: '@sunny.kitchen.demo', onscreen: 'POV: a\nb', transcript: 'said', caption: 'cap', transcribed: true };
  const r = load({ sw: [card], ai: (b) => Promise.resolve({ ok: true, text: String(b.text).split('\n§§§\n').map((x) => 'DE ' + x).join('\n§§§\n') }) });
  const h = r.W.StudioShare.cardHTML(card);
  for (const l of ['en', 'de', 'es']) assert.match(h, new RegExp('data-ss="lang" data-l="' + l + '"'));
  assert.match(h, />In German</); assert.match(h, /data-ss="who" data-h="@sunny\.kitchen\.demo"/); assert.match(h, /All videos from @sunny\.kitchen\.demo/);
  assert.strictEqual((h.match(/data-ss="copy"/g) || []).length, 3, 'Copy on each text');
  r.W.StudioShare.translate(card, 'de'); await flush();
  const tr = r.calls.filter((c) => c && c.action === 'translate');
  assert.strictEqual(tr.length, 1); assert.strictEqual(tr[0].to, 'de');
  assert.strictEqual(r.patched.length, 1); assert.deepStrictEqual(J(r.patched[0][1].tr.de), { transcript: 'DE said', onscreen: 'DE POV: a\nb', caption: 'DE cap' });
  const r2 = load({ sw: [card] }); r2.W.StudioShare.translate(Object.assign({}, card, { tr: { de: { transcript: 'x', onscreen: 'y', caption: 'z' } } }), 'de');
  assert.strictEqual(r2.calls.filter((c) => c && c.action === 'translate').length, 0, 'a kept translation is not asked again');
});

test('In my words: shown when the server answers remix; hidden, silently, on bad_action', async () => {
  const card = { id: 'V1', src: 'share', link: LINK, creator: 'x', onscreen: 'text', transcript: '', caption: '' };
  const on = load({ sw: [card] });
  on.W.StudioShare.cardHTML(card); await flush();
  assert.match(on.W.StudioShare.cardHTML(card), /data-ss="mine"/);
  assert.ok(on.calls.some((c) => c.probe && c.action === 'remix' && c.text === ''), 'asked with an empty text (nothing counted)');
  const off = load({ sw: [card], probe: () => Promise.reject(new Error('bad_action')) });
  off.W.StudioShare.cardHTML(card); await flush();
  assert.doesNotMatch(off.W.StudioShare.cardHTML(card), /data-ss="mine"/);
  assert.deepStrictEqual(off.toasts, [], 'says nothing');
  assert.ok(off.store['lowi.studio.remix.no2'], 'not asked again for a while');
});

test('In my words: first time asks for 2 or 3 own captions (kept on this phone), then sends up to 5 samples with the shown text', async () => {
  const card = { id: 'V1', src: 'share', link: LINK, creator: 'x', onscreen: 'POV text', transcript: '', caption: '' };
  const r = load({ sw: [card], ai: (b) => Promise.resolve({ ok: true, text: 'my way' }) });
  r.W.StudioShare.remix(card);
  assert.strictEqual(r.calls.filter((c) => c && c.action === 'remix' && !c.probe).length, 0, 'no samples yet: no call');
  assert.match(SS, /How do you write\? Paste 2 or 3 of your own captions/);
  r.store['lowi.studio.voice.v1'] = JSON.stringify(['a', 'b', 'c', 'd', 'e', 'f']);
  r.W.StudioShare.remix(card); await flush();
  const m = r.calls.filter((c) => c && c.action === 'remix' && !c.probe);
  assert.strictEqual(m.length, 1); assert.strictEqual(m[0].text, 'POV text'); assert.strictEqual(m[0].samples.length, 5);
  assert.deepStrictEqual(J(r.patched[0][1].remix), { text: 'my way', lang: '' });
});

test('copy is in English, German and Spanish, short', () => {
  const r = load({});
  for (const [k, v] of Object.entries(r.W.StudioShare._T)) { assert.strictEqual(v.length, 3, k); v.forEach((s) => { assert.ok(s && s.length < 120, k); assert.doesNotMatch(s, /[—–]/, k); }); }
});

test('the Swipe file keeps the person\'s own cards (their account) and shows them first; the owner\'s go into the Swipe file itself', () => {
  const h = R('studio/index.html');
  assert.match(h, /if \(window\.StudioAcc && StudioAcc\.swipe\) SW = SW\.concat\(StudioAcc\.swipe\(\)\.map/);
  assert.match(h, /if \(OWNER && FULL && SB\) \{ DOC\.swipe = \(DOC\.swipe \|\| \[\]\)\.concat\(\[o\]\); return save\(\)/);
  assert.match(h, /savedByYou: \['Saved by you', 'Von dir gespeichert', 'Guardados por ti'\]/);
  assert.match(h, /var FULL = window\.StudioFull\(\) \|\| !!x\.own;/, 'your own card opens without membership');
  assert.match(h, /x\.src === 'share' && window\.StudioShare \? StudioShare\.cardHTML\(x\) : rowsHTML\(x, tr, strat, why\)/);
});

test('accounts.js: own cards merge by id across phones, a removed card stays removed', () => {
  const store = {};
  store['lowi.studio.accounts.v1'] = JSON.stringify({ t: 1, cur: 'a', list: [{ id: 'a', name: 'Food' }], swipe: [{ id: 'V1', ts: 1, at: 1 }, { id: 'V2', ts: 2, at: 1 }] });
  store['lowi.studio.accounts.v1.best'] = JSON.stringify({ t: 2, cur: 'a', list: [{ id: 'a', name: 'Food' }], swipe: [{ id: 'V3', ts: 3, at: 1 }, { id: 'V1', ts: 1, at: 5, tr: { de: {} } }], swipeGone: ['V2'] });
  const ls = { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: (k) => delete store[k] };
  const el = { addEventListener() {}, style: {}, querySelectorAll: () => [], classList: { add() {}, remove() {}, contains() {} } };
  const win = { document: { addEventListener() {}, getElementById: () => null, querySelector: () => null, createElement: () => el, body: el, head: el, documentElement: el }, localStorage: ls, setTimeout: () => 1, clearTimeout() {}, STUDIO: { esc: (x) => x, L: 'en', t: (k) => k, toast() {}, hue: () => 1 } };
  win.window = win; vm.runInContext(R('studio/accounts.js'), vm.createContext(Object.assign(win, { console, JSON, Date, Math, Promise, Object, Array, String, Number, navigator: {} })));
  const A = win.StudioAcc, ids = () => J(A.swipe().map((c) => c.id));
  assert.deepStrictEqual(ids(), ['V3', 'V1']); assert.ok(A.swipe()[1].tr, 'the newer copy of a card wins');
  A.swipeAdd({ id: 'V4', ts: 4 }); assert.deepStrictEqual(ids(), ['V4', 'V3', 'V1']);
  A.swipeSet('V4', { remix: { text: 'x' } }); assert.strictEqual(A.swipe()[0].remix.text, 'x');
  A.swipeDel('V3'); assert.deepStrictEqual(ids(), ['V4', 'V1']); assert.ok(JSON.parse(store['lowi.studio.accounts.v1']).swipeGone.includes('V3'));
});

test('server (written, not deployed): "words" also answers views and handle; "remix" for signed-in members, counted like words', () => {
  const s = R('supabase/functions/studio-ai/index.ts');
  /* 30 Dec 2026 (DECISIONS.md "the Creator Studio has no AI of its own"): fetched once; when the assistant's answer is in, they come out of what was kept */
  assert.match(s, /const vi = \{ views: Number\(had\?\.views\) \|\| 0 \}, m = had \? had\.m \|\| \{\} : await meta\(link\), v = had \? null : \/tiktok\\\.com\/i\.test\(link\) \? await tiktokVideo\(link, vi\) : await instagramVideo\(link\);/);
  /* 27 Dec 2026 (Make a video (AI)): with `watch` the same answer also carries what was seen (seconds, cuts, energy, the first picture's set-up); without it the answer is as before */
  assert.match(s, /transcribed: true, handle: clip\(m\.handle, 80\), views: vi\.views, \.\.\.\(seen \? \{ seen \} : \{\}\) \}\);/);
  assert.match(s, /if \(body\.action === "remix"\) \{/);
  const block = s.slice(s.indexOf('if (body.action === "remix")'), s.indexOf('if (body.action === "fill")'));
  assert.ok(block.indexOf('error: "bad_request"') < block.indexOf('who(req, "words")'), 'an empty text answers before anything is counted');
  assert.match(block, /const w = await who\(req, "words"\); if \(!w\.sub\) return out\(req, w\.why \? 403 : 401, \{ error: w\.why \|\| "sign_in" \}\);/);
  assert.match(block, /\(await mine\(req, w, body\)\)\.ask\("text", \{ kind: "remix"/); assert.doesNotMatch(block, /take\(/, 'nothing is counted against the app\'s AI (before: 30 a day)');
  assert.match(block, /slice\(0, 5\)/, 'up to 5 of their own captions');
  assert.match(block, /Keep the meaning/);
});
