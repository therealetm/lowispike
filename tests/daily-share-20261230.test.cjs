'use strict';
/* 30 Dec 2026, evening (DECISIONS.md "instant things: the app's own AI again"). Emmanuel: "the pictures that the people send in the community,
   the group, there should be like a progress bar where they see how many pictures left based on the credits. They should be able to see how
   many free credits they still have for that day. And I guess the more people use the free credits, the less they get" · "you don't make it
   clear that they have to copy this and send it to that" · "our camera within the studio is special because it is a dual camera".
   Run for real here: the server's photo check (supabase/functions/food-photo) on a pretend share and a pretend Google, ai-share.js on a
   pretend page, the words of the Studio's waiting line (studio/helper.js). The share's own SQL: tools/sqltest/ai_share.mjs. */
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path'), vm = require('vm');
const { edgeSource } = require('./lib-edge-source.cjs');
const ROOT = path.join(__dirname, '..'), R = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');
const J = (b, s) => new Response(JSON.stringify(b), { status: s || 200, headers: { 'Content-Type': 'application/json' } });
const UID = '00000000-0000-4000-8000-0000000000a2', UNTIL = '2026-12-31T23:00:00Z';

/* ---------- the photo check on the server ---------- */
function photoServer(o = {}) {
  const S = { of: 12, used: 3, left: 9, until: UNTIL, member: false, owner: false, ...(o.share || {}) }, log = { rpc: [], models: [] }; let serve = null;
  const ctx = vm.createContext({ console: { error() { }, log() { } }, URL, URLSearchParams, Response, Request, Headers, TextEncoder, TextDecoder, setTimeout, clearTimeout, Date, Intl, AbortController, AbortSignal, crypto: globalThis.crypto, atob, btoa,
    Deno: { env: { get: (k) => ({ SUPABASE_URL: 'https://sb.test', SUPABASE_ANON_KEY: 'anon', SUPABASE_SERVICE_ROLE_KEY: 'sr', GEMINI_API_KEY: 'k1', GEMINI_MODEL: o.models || '' })[k] || undefined }, serve: (f) => { serve = f; } },
    fetch: async (u, i = {}) => { u = String(u);
      if (u.endsWith('/auth/v1/user')) return J({ id: UID, app_metadata: {} });
      if (u.endsWith('/rpc/is_app_owner')) return J(!!o.owner);
      if (/\/rpc\/fn_rate_take/.test(u)) return J(true);
      const m = /\/rpc\/ai_share_(\w+)$/.exec(u);
      if (m) { log.rpc.push(m[1]); if (o.down) return J({}, 500); if (m[1] === 'take') { if (S.left <= 0 && !S.owner) return J({ ...S, ok: false, why: o.why || 'mine' }); S.used++; S.left = Math.max(0, S.left - 1); return J({ ...S, ok: true }); } if (m[1] === 'give') { S.used--; S.left++; } return J(S); }
      if (/\/auth\/v1\/admin\/users\//.test(u)) { log.rpc.push('old'); return J({}); }
      if (/generativelanguage/.test(u)) { log.models.push(/models\/([^:]+):/.exec(u)[1]); const st = (o.google || [])[log.models.length - 1] || 200; return st === 200 ? J({ candidates: [{ content: { parts: [{ text: JSON.stringify({ is_food: true, dishes: [{ name: 'Rice', portion: '1 bowl', kcal: 200 }] }) }] } }] }) : J({ error: {} }, st); }
      throw new Error('no network: ' + u); } });
  vm.runInContext(edgeSource('supabase/functions/food-photo/index.ts'), ctx);
  const ask = async (method, body) => { const r = await serve(new Request('https://sb.test/functions/v1/food-photo', { method, headers: { authorization: 'Bearer a.b.c', 'content-type': 'application/json' }, body: body ? JSON.stringify(body) : undefined })); return { status: r.status, ...(await r.json()) }; };
  return { log, S, state: () => ask('GET'), photo: () => ask('POST', { image: 'QUJD'.repeat(60), mime: 'image/jpeg', lang: 'en' }) };
}
test('a photo check is one of the daily share, and every answer says what is left and when it is full again', async () => {
  const s = photoServer(); let r = await s.state(); assert.deepEqual([r.limit, r.left, r.until, r.member], [12, 9, UNTIL, false]);
  r = await s.photo(); assert.equal(r.status, 200, JSON.stringify(r)); assert.deepEqual([r.limit, r.left], [12, 8]); assert.deepEqual(s.log.rpc.filter(x => x !== 'state'), ['take']);
});
test('used up: no photo is read, and it says limit; everybody\'s pot being empty is "busy", not the person\'s fault', async () => {
  let s = photoServer({ share: { left: 0, used: 12 } }), r = await s.photo(); assert.deepEqual([r.status, r.error, r.left, r.until], [429, 'limit', 0, UNTIL]); assert.equal(s.log.models.length, 0);
  s = photoServer({ share: { left: 0 }, why: 'all' }); r = await s.photo(); assert.deepEqual([r.status, r.error], [429, 'busy']);
});
test('a model without free answers hands over to the next; when nobody can, the tap is given back', async () => {
  let s = photoServer({ google: [429, 200] }), r = await s.photo(); assert.equal(r.status, 200); assert.equal(s.log.models.length, 2); assert.notEqual(s.log.models[0], s.log.models[1]); assert.equal(r.left, 8);
  s = photoServer({ google: Array(9).fill(429) }); r = await s.photo(); assert.deepEqual([r.status, r.error, r.left], [429, 'busy', 9]); assert.deepEqual(s.log.rpc, ['take', 'give']);
});
test('the owner is counted and never stopped', async () => {
  const s = photoServer({ owner: true, share: { left: 0, used: 40, owner: true } }), r = await s.photo(); assert.equal(r.status, 200); assert.equal(r.owner, true);
});

/* ---------- the bar ---------- */
function page(lang, o = {}) {
  const store = {}, heard = [], bars = [], W = { addEventListener: (n, f) => { (W['on:' + n] = W['on:' + n] || []).push(f); }, dispatchEvent: (e) => { heard.push(e.type); (W['on:' + e.type] || []).forEach(f => f(e)); } };
  if (o.rpc) W.STUDIO = { L: lang, sb: () => ({ auth: { getSession: async () => ({ data: { session: { access_token: 'x' } } }) }, rpc: async (n) => { heard.push(n); return { data: o.rpc }; } }) }; else W.LOWI_LANG = lang;
  const D = { documentElement: { lang }, head: { appendChild() { } }, createElement: () => ({ setAttribute() { }, set innerHTML(h) { this.firstElementChild = this.firstChild = { html: h }; } }), querySelectorAll: () => bars };
  const ctx = vm.createContext({ window: W, document: D, Date, Math, JSON, Number, String, Promise, Array, CustomEvent: function (t, d) { this.type = t; this.detail = d && d.detail; }, localStorage: { getItem: k => store[k] || null, setItem: (k, v) => { store[k] = v; } } });
  vm.runInContext(R('ai-share.js'), ctx); return { A: W.LowiAiShare, heard, store, W, bars };
}
const soon = () => new Date(Date.now() + 4 * 3600e3).toISOString(), flat = x => JSON.parse(JSON.stringify(x));
test('nothing is shown while the number is not known: never a guess', () => {
  const { A } = page('en'); assert.equal(A.get(), null); assert.equal(A.bar('photo'), ''); assert.equal(A.zero(), false);
  A.took({ limit: 10, left: 4 }); assert.equal(A.bar('photo'), '', 'an old server says no moment: not this number');
});
test('it says how many of how many, in three languages, for a person who sees it and for one who hears it', () => {
  for (const [l, w, x] of [['en', 'Photo checks today', '9 of 12 left'], ['de', 'Foto-Checks heute', 'noch 9 von 12'], ['es', 'Fotos hoy', 'quedan 9 de 12']]) {
    const { A } = page(l); A.took({ limit: 12, left: 9, until: soon() }); const h = A.bar('photo'); assert.match(h, new RegExp('aria-label="' + w + ': ' + x + '"')); assert.match(h, /width:75%/); assert.match(h, new RegExp('<i>' + x)); assert.doesNotMatch(h, /<button/);
  }
});
test('nothing left: the hour it is full again; when that hour has come, the old number is forgotten; the owner has no limit', () => {
  const { A } = page('de'); A.took({ of: 12, left: 0, until: soon() }); assert.equal(A.zero(), true); assert.match(A.say(), /^leer, neu ab \d\d:\d\d$/); assert.match(A.bar('ai'), /is-zero/);
  A.took({ of: 12, left: 0, until: new Date(Date.now() - 5).toISOString() }); assert.equal(A.get(), null); assert.equal(A.zero(), false);
  A.took({ of: 20, left: 0, until: soon(), owner: true }); assert.equal(A.zero(), false); assert.equal(A.say(), 'ohne Grenze');
});
test('the server is asked once for several places at the same time, and the photo check\'s own answer moves the bar', async () => {
  const p = page('en', { rpc: { of: 12, used: 2, left: 10, until: soon(), member: true, owner: false, on: true } }); await Promise.all([p.A.load(), p.A.load(), p.A.load()]); await p.A.load();
  assert.equal(p.heard.filter(x => x === 'ai_share_me').length, 1); assert.equal(p.A.get().left, 10); assert.equal(p.A.get().member, true);
  p.W.dispatchEvent({ type: 'lowi:photo-left', detail: { limit: 12, left: 9, until: p.A.get().until } }); assert.equal(p.A.get().left, 9); assert.ok(p.heard.includes('lowi:ai-share'));
});
test('it stands where a photo or a tap is spent: the chat, the camera, the Studio\'s front and the page that explains it', () => {
  const C = R('community-chat.js'), i = C.indexOf('<div id="csShare"></div>'); assert.ok(i > 0 && C.indexOf('cm-inrow', i) - i < 400, 'right over the text bar');
  const f = /\nfunction shareBar\(\)\{(.*)\}\n/.exec(C); assert.ok(f, 'a function of its own, not one inside another'); assert.match(f[1], /scope&&threadOpen&&!sel/); assert.match(R('cam-sheet.js'), /A\.bar\('photo'\)/);
  const P = R('studio/plan.js'); assert.match(P, /A\.bar\('ai'\)/); assert.match(R('studio/space.js'), /W\.StudioPlan\.aiHTML\(\) \+ W\.StudioPlan\.tileHTML\(\)/);
  assert.match(R('index.html'), /<script src="ai-share\.js\?v=/); assert.match(R('studio/index.html'), /<script src="\.\.\/ai-share\.js\?v=/); assert.match(R('sw.js'), /ai-share\.js/);
});

/* ---------- the waiting line ---------- */
const C = require('../studio/connect-core.js');
function line() {
  const el = () => ({ classList: { add() { }, remove() { }, toggle() { }, contains: () => false }, style: { setProperty() { } }, setAttribute() { }, getAttribute: () => null, addEventListener() { }, appendChild() { }, contains: () => false, querySelector: () => null, offsetHeight: 0 });
  const W = { StudioConnectCore: C, STUDIO: { L: 'en' }, addEventListener() { }, fetch: async () => J({}) }, D = { ...el(), body: el(), documentElement: el(), getElementById: () => null, createElement: el, querySelectorAll: () => [], hidden: false };
  const ctx = vm.createContext({ window: W, document: D, localStorage: { getItem: () => null, setItem() { }, removeItem() { } }, sessionStorage: { getItem: () => null, setItem() { }, removeItem() { } }, setTimeout: () => 0, clearTimeout() { }, setInterval: () => 0, clearInterval() { }, Response, Date, Math, JSON, Promise, URL, navigator: {}, location: { search: '', href: '' }, crypto: globalThis.crypto, console });
  vm.runInContext(R('studio/helper.js'), ctx); return W.StudioHelper;
}
/* joined with "no copy may promise when an assistant will look in" (DECISIONS.md, 30 Dec 2026, night): no number at all. Before: seconds while they were true. */
/* 31 Dec 2026 (Emmanuel: "it's just lying"): it does not know yet, and the steps are there at once. Before: "has not picked it up yet", the steps after a while. */
test('no made-up countdown: it says that the assistant does not know yet, and offers the steps at once', () => {
  const H = line(), q = C.WORKS.quiet, say = (l, waits, ago) => { const x = H._say({ state: 'queued', waits, line: l }, ago || 0, false); return [x.say, x.stuck]; };
  for (const [sec, ago] of [[40, 0], [5, 0], [40, 50]]) { const a = say({ state: 'soon', sec }, 1, ago); assert.match(a[0], /does not know about it yet/); assert.doesNotMatch(a[0], /\d/); assert.equal(a[1], true); }
  const s = say({ state: 'soon', sec: 5 }, q + 1); assert.equal(s[1], true, 'and it does not say that for ever'); assert.match(s[0], /does not know about it yet/);
});
test('the nudge is one slim line first; three numbered steps and the way to stop only after a tap; never over the camera', () => {
  const H = R('studio/helper.js'), css = R('studio/connect.css'); assert.match(H, /big = x\.stuck && BIG;/); assert.match(H, /data-sh="how"/); assert.match(H, /\['hpS1', 'hpS2', 'hpS3'\]/); assert.match(H, /xBtn\('fold', 'hpFold', DOWN\)/);
  assert.match(css, /\.sh-bar\.is-cam\{display:none\}/); assert.match(H, /b\.hidden = !x \|\| cam;/);
  for (const k of ['hpS1', 'hpS2', 'hpS3', 'hpUsed', 'hpBusy', 'hpPause', 'hpHow']) assert.equal(new Set(['en', 'de', 'es'].map(l => C.t(k, l, { n: 'X', t: '1' }))).size, 3, k + ' in three languages');
});
test('the order for the assistant says whose Studio it is and that the person agrees, so it does not ask back twice', () => {
  for (const l of ['en', 'de', 'es']) { const s = C.wakeSay(l, 'https://x.test/go/1'); assert.match(s, /https:\/\/x\.test\/go\/1$/); assert.match(s, { en: /my own LOWiSPIKE Studio.*do not need to ask me first/, de: /mein eigenes LOWiSPIKE Studio.*nicht erst fragen/, es: /mi propio LOWiSPIKE Studio.*No hace falta que me preguntes/ }[l]); }
});
test('the queue of videos says until when it rests, from the server\'s moment, and nothing when that is over', () => {
  const H = line(); assert.match(H.pause({ kind: 'reset', until: new Date(Date.now() + 3600e3).toISOString() }), /until \d\d:\d\d/); assert.equal(H.pause({ kind: 'reset', until: new Date(Date.now() - 1).toISOString() }), ''); assert.equal(H.pause({ kind: 'connect', until: soon() }), ''); assert.equal(H.pause(null), '');
});
test('a run the app\'s own AI is writing is looked at every three seconds, not in circles', () => {
  assert.match(R('studio/live.js'), /if \(st === 'none'\) \{ if \(Date\.now\(\) > until\) return fail\('timeout'\); return setTimeout\(poll, 3000\); \}/);
});
test('both bars of the Studio show what is LEFT: 20 of 45 seconds used is one full box, one two thirds full and an empty one', () => {
  const P = R('studio/plan.js'), i = P.indexOf('  function barHTML(need)'), f = new Function('get', 'C', P.slice(i, P.indexOf('\n  }\n', i) + 4) + ';return barHTML;'), wid = h => [...h.matchAll(/is-left" style="width:([\d.]+)%/g)].map(m => +m[1]);
  assert.deepEqual(wid(f(() => ({ week: 45, used: 20, left: 25, more: false }), C)(0)), [100, 66.7, 0]); assert.deepEqual(wid(f(() => ({ week: 45, used: 0, left: 45, more: false }), C)(15)), [100, 100, 0], 'what this video takes is the lighter end');
});
