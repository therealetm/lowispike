'use strict';
/* 30 Dec 2026 (night, Emmanuel): the Food video's "What is on your photo" step waited for Muse with a banner that promised
   "Muse looks in again in about 25 seconds" — but the app never messages the Muse, so a person could wait forever for a tiny
   job. Now: the meal-photo read runs on Gemini inside the app, in the request itself (the same key/models as food-photo);
   generation, scripts and video jobs stay with the person's own Muse. And no copy anywhere promises when an assistant will
   look in: a real Muse job says plainly that it has not been picked up yet and has ONE "Copy to Muse" button whose text is
   the ready-made wake sentence (job link + one line what to do). */
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), R = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');
const C = require('../studio/connect-core.js');

test('no misleading polling copy remains anywhere in the Studio or its server copy', () => {
  const files = fs.readdirSync(path.join(ROOT, 'studio')).filter((x) => /\.js$/.test(x)).map((x) => 'studio/' + x)
    .concat(['supabase/functions/studio-mcp/connect-core.ts', 'supabase/functions/ai-media/index.ts']);
  for (const f of files) {
    const s = R(f);
    assert.doesNotMatch(s, /looks in again in about|schaut in etwa|vuelve a mirar en unos/, f);
    assert.doesNotMatch(s, /hpSoon/, f);
  }
  /* the honest sentence exists in all three languages */
  for (const L of ['en', 'de', 'es']) assert.match(C.t('hpNo', L, { n: 'Muse' }), /Muse/, L);   /* 31 Dec 2026: said plainer, and the assistant is not blamed for what nobody sent. Before: hpNotYet, "has not picked it up yet" */
  assert.strictEqual(C.t('hpNo', 'en', { n: 'Muse' }), 'Muse does not know about it yet.');
  assert.match(C.t('hpNo', 'de', { n: 'Muse' }), /noch nicht/);
});

test('the helper line and the hand-off page use the honest sentence, never a countdown promise', () => {
  const h = R('studio/helper.js'), ho = R('studio/handoff.js');
  assert.match(h, /'hpNo'/); assert.match(ho, /t\('hoSub'\)/); assert.match(C.t('hoSub', 'en', { n: 'Muse' }), /knows nothing about this video yet\. You send it there yourself/);
  assert.doesNotMatch(h + ho, /hpSoon|timeOf\(Math\.max\(10, l\.sec/);
});

/* rewritten the same night, when the two halves of this work were joined (DECISIONS.md "the two halves joined"). Before: it read the text of a
   Google call of ai-media's own, with a counter of its own. The read takes the one road of all instant things now (helper.ts), so the
   function runs here for real, against a pretend Google and a pretend assistant. */
const { edgeSource } = require('./lib-edge-source.cjs'), { ownAi } = require('./lib-own-ai.cjs'), vm = require('node:vm');
const PHOTO = Buffer.alloc(300, 7).toString('base64'), PLATE = { title: 'Pasta', steps: ['pasta', 'tomatoes', 'basil'], places: [{ x: 300, y: 400 }, { x: 500, y: 500 }, { x: 700, y: 300 }] };
function mediaFn(o) {
  let h = null; const ai = ownAi(() => ({ title: 'Bowl', steps: ['rice', 'egg', 'leek'], places: PLATE.places }), { on: !!o.on, quick: o.quick, later: true }), json = (b, s = 200) => new Response(JSON.stringify(b), { status: s });
  if (o.share) ai.share = o.share;
  const env = { SUPABASE_URL: 'https://sb.test', SUPABASE_SERVICE_ROLE_KEY: 'sr', SUPABASE_ANON_KEY: 'an', GEMINI_API_KEY: 'k' };
  const ctx = vm.createContext({ RC: require('../studio/remix-core.js'), Deno: { env: { get: (k) => env[k] }, serve: (f) => { h = f; } }, Response, Request, Headers, URL, AbortSignal, TextEncoder, TextDecoder, setTimeout, clearTimeout, crypto: require('node:crypto').webcrypto, atob, btoa, console: { error() { }, log() { } },
    fetch: async (u, i = {}) => { u = String(u); const m = await ai.route(u, i); if (m) return m; if (u.includes('/auth/v1/user')) return json({ id: '11111111-1111-4111-8111-111111111111' }); if (u.includes('is_app_owner')) return json(false); if (u.includes('studio_member_uid')) return json(o.member !== false); return json({}); } });
  vm.runInContext(edgeSource('supabase/functions/ai-media/index.ts').replace(/^import RC from .*$/m, ''), ctx);
  const tap = ai.name(); return { ai, ask: async () => { const r = await h(new Request('https://f/x', { method: 'POST', headers: { authorization: 'Bearer t', 'content-type': 'application/json' }, body: JSON.stringify({ ...tap, action: 'plan', room: 'studio', food: PHOTO, spots: true, lang: 'en' }) })); return { status: r.status, j: await r.json() }; } };
}
test('the photo step calls the Gemini route in ai-media plan, in the same request', async () => {
  const f = mediaFn({ quick: () => PLATE }), r = await f.ask();
  assert.strictEqual(r.status, 200, 'answered in the request itself, nobody connected'); assert.deepStrictEqual([r.j.title, r.j.steps, r.j.via, r.j.spots.length], ['Pasta', PLATE.steps, 'gemini', 3]);
  assert.strictEqual(f.ai.quick.length, 1); assert.strictEqual(f.ai.quick[0].files[0].b64, PHOTO, 'Google gets the photo'); assert.strictEqual(f.ai.asks.length, 0, 'the assistant is not asked');
  assert.deepStrictEqual([f.ai.takes.length, f.ai.gives.length], [1, 0], 'one of the daily share, like a photo read in Scan');
  /* a reading without parts is asked once more, and it is still one tap */
  let n = 0; const g = mediaFn({ quick: () => (++n === 1 ? { title: 'Pasta', steps: [] } : PLATE) }), r2 = await g.ask(); assert.strictEqual(r2.j.via, 'gemini'); assert.deepStrictEqual([g.ai.quick.length, g.ai.takes.length], [2, 1]);
  /* Gemini is for this small lookup only, never for a picture or a video, and the function holds no key and no address of its own */
  const s = R('supabase/functions/ai-media/index.ts'), rest = s.slice(s.indexOf('if (b.action === "image")')); assert.doesNotMatch(rest, /h\.ask\(|quick:/); assert.doesNotMatch(s, /generativelanguage|GEMINI_/);
  const page = R('studio/ai-media.js');
  assert.match(page, /FD\.via = j\.via/); assert.match(page, /via === 'gemini'/); assert.match(page, /viaG:/);
});
test('the photo step falls back to the assistant when Gemini gives nothing: busy, or the day\'s share is used up; nobody there: it says which of the two', async () => {
  for (const o of [{ quick: () => ({ http: 429 }) }, { quick: () => PLATE, share: { ok: false, why: 'mine', of: 9, used: 9, left: 0, until: '2026-12-31T23:00:00Z' } }]) {
    const f = mediaFn({ ...o, on: true }); let r = await f.ask(); assert.strictEqual(r.status, 202, 'the assistant has it'); r = await f.ask();
    assert.strictEqual(r.status, 200); assert.deepStrictEqual([r.j.title, r.j.via], ['Bowl', 'helper']); assert.strictEqual(f.ai.asks.length, 1);
    const alone = await mediaFn(o).ask(); assert.deepStrictEqual([alone.status, alone.j.error], [429, o.share ? 'share_used' : 'busy']);
  }
  const m = mediaFn({ quick: () => PLATE, member: false }), r = await m.ask(); assert.deepStrictEqual([r.status, m.ai.takes.length], [403, 0], 'members\' room, and nothing counted at the door');
});

test('the Copy to Muse button: one button, its label, and the sentence it copies', () => {
  const core = R('studio/connect-core.js');
  for (const L of ['en', 'de', 'es']) assert.match(C.t('hpCopy', L, { n: 'Muse' }), /Muse/, L);
  assert.strictEqual(C.t('hpCopy', 'en', { n: 'Muse' }), 'Copy and open Muse');   /* 31 Dec 2026: what the tap does. Before: Copy to Muse */
  const h = R('studio/helper.js');
  assert.match(h, /data-sh="wake"/, 'the one button in the helper line');
  assert.match(h, /'hpCopy'/, 'labelled Copy to Muse');
  assert.match(h, /StudioHandoff\.give\(e, core\(\)\.wakeSay\(lang\(\), WAKE\.url\)\)/, 'it copies the ready-made sentence (1 Jan 2027, night: through the page Copied)');
  /* the sentence itself: the Studio link plus one line what to do, in the person's language */
  const say = C.wakeSay('en', 'https://example.test/go/ABC');
  assert.match(say, /https:\/\/example\.test\/go\/ABC/);
  /* joined the same night: it also says whose Studio it is and that the person agrees, so nobody has to say yes twice. Before: "Please open this link, do it now" */
  assert.match(say, /Something waits for you there: open the link, do it now and send the answer back there/);
  assert.strictEqual((say.match(/https?:\/\//g) || []).length, 1, 'one link, one line of instruction');
  /* and the stuck state that carries the button says it has not been picked up yet, in plain words. The same night, joined: ONE sentence
     (hpNotYet) for both; before, hpStuck was a second one. The button stands under "Show me", as the first of three steps. */
  assert.match(h, /\{say: t\(COPIED && Date\.now\(\) - COPIED < 600000 \? 'hpSent' : 'hpNo'\), sub: '', stuck: true\}/, '31 Dec 2026: the steps are there at once'); assert.doesNotMatch(core, /hpStuck|hpSec|hpNow/);
  assert.match(core, /hpCopy:/);
});

test('the food page still gives the editable plate box, so a read can be corrected by hand', () => {
  const page = R('studio/ai-media.js');
  assert.match(page, /id="amPlate"/); assert.match(page, /function typed\(/);
});

/* 31 Dec 2026 (Emmanuel: "every time it says it's going to tell something to Muse, it doesn't"): the claim is gone altogether. Before: allowed once the job was running. */
test('exhibit A: no page claims that the app told Muse anything', () => {
  const h = R('studio/handoff.js');
  assert.doesNotMatch(h, /autoHTML|hoAutoOn|hoAutoS|pvOkOn|pvOkSoon/);
  for (const k of ['hoAutoOn', 'hoAutoS', 'pvOkOn', 'pvOkSoon', 'hpWait', 'hpGo']) assert.strictEqual(C.TX[k], undefined, k);
  /* the word "is on it" only where its own progress says so */
  for (const k in C.TX) if (/^(ho|pvOk|hpNo|hpSent|nx|tx|ch)/.test(k)) assert.doesNotMatch(C.TX[k][0], /\{n\} is on it|by itself|takes it now/, k);
  /* and where somebody has to be told, nothing turns */
  for (const f of ['goHTML', 'sendHTML', 'changedHTML', 'hand', 'handHTML', 'textHTML']) { const at = h.indexOf('function ' + f + '('); assert.ok(at > 0, f); assert.doesNotMatch(h.slice(at, h.indexOf('\n  }', at) > 0 ? h.indexOf('\n  }', at) : at + 900), /SPIN/, f); }
});
