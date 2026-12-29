'use strict';
/* 27 Dec 2026 (night): which model makes the video, and your own key (DECISIONS.md "27 Dec 2026 (night): which model makes it, and
   your own key"). The owner, about a creator app he had seen: "within the app they were able to use whatever video model they
   want. I want to do that too ... and I don't know if he did it in a way where he would profit from it, or where it's just somehow
   you use your API key or whatever." Decided: credits by default, and for members their own key.
   What is pinned here:
   - ONE list of models, the same on the phone and on the server; a model's credits are worked out from its price, never typed;
   - `models` lists what is on for this person; a request that names no model and sends no key is what it always was;
   - a person's own key is used for the one request it came with: in no stored row, no log line, no answer; it never mixes with
     the app's key, in either direction; a refused key says so (own_key) and takes nothing;
   - the second provider keeps every protection of the first (the server function itself runs here against a stand-in for its
     database, the model marketplace and Google; nothing leaves this machine);
   - the screen: a chip only when there is more than one model, the number beside send, the page "Your own key" in three languages.
   Every key in this file is made up and says so. */
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path'), url = require('url');
const ROOT = path.join(__dirname, '..'), R = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const C = require('../studio/remix-core.js');
const UI = R('studio/remix.js'), CSS = R('studio/remix.css'), HOME = R('studio/home.js'), AM = R('studio/ai-media.js'), OK = R('studio/own-key.js'), FN = R('supabase/functions/ai-media/index.ts'), HTML = R('studio/index.html');
const fnBody = (src, name) => { const a = src.indexOf('function ' + name + '('); assert.ok(a >= 0, name); const b = src.indexOf('\n  function ', a + 10); return src.slice(a, b < 0 ? undefined : b); };

/* ---------------- the stand-in the server function talks to ---------------- */
const SRK = 'made-up-service-role-key', BASE = 'https://db.example';
const LENA = '11111111-1111-4111-8111-111111111111', TOM = '22222222-2222-4222-8222-222222222222', ANA = '33333333-3333-4333-8333-333333333333';
const SESSIONS = { 'session-lena': LENA, 'session-tom': TOM, 'session-ana': ANA };   /* Lena: member, Tom: owner, Ana: signed in, no member */
const KEYS = { app: 'fal-app-key-not-real-000000', appG: 'google-app-key-not-real-0000', own: 'fal-test-key-not-real:secretpart12345', ownG: 'google-test-key-not-real-1234', bad: 'fal-refused-key-not-real-0000', broke: 'fal-empty-account-key-not-real' };
const J = (status, body) => new Response(typeof body === 'string' ? body : JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
const MP4 = Buffer.from('0000001c667479706d703432000000006d70343269736f6d0000000866726565', 'hex'), IMG = Buffer.alloc(240, 7).toString('base64');
function world(o) {
  o = o || {};
  const w = { log: [], out: [], credits: { [LENA]: 100, [ANA]: 100, [TOM]: 0 }, jobs: [], members: new Set([LENA]), owners: new Set([TOM]), fal: {}, veo: {}, n: 0,
    env: Object.assign({ SUPABASE_URL: BASE, SUPABASE_ANON_KEY: 'made-up-anon-key', SUPABASE_SERVICE_ROLE_KEY: SRK, GEMINI_API_KEY: KEYS.appG, FAL_KEY: KEYS.app }, o.env || {}),
    steps: o.steps || ['IN_QUEUE', 'IN_PROGRESS', 'COMPLETED'], result: o.result || 'ok', now: new Date().toISOString() };
  const falKey = h => (h.get('authorization') || '').replace(/^Key\s+/, '');
  const falGate = key => key === KEYS.bad ? J(401, { detail: 'Invalid API key: ' + key }) : key === KEYS.broke ? J(403, { detail: 'User is locked. Reason: Exhausted balance. Top up your balance.' }) : (key === KEYS.app || key === KEYS.own) ? null : J(401, { detail: 'No such key' });
  w.fetch = async (input, init) => {
    init = init || {}; const u = new URL(String(input)), h = new Headers(init.headers || {}), body = init.body ? String(init.body) : '', method = init.method || 'GET';
    const e = { host: u.host, method, path: u.pathname + u.search, body, auth: h.get('authorization') || '', goog: h.get('x-goog-api-key') || '' }; w.log.push(e);
    if (u.origin === BASE) {
      const who = e.auth.replace(/^Bearer\s+/, '');
      if (u.pathname === '/auth/v1/user') return SESSIONS[who] ? J(200, { id: SESSIONS[who], email: 'someone@mail.example' }) : J(401, { msg: 'bad' });
      const p = u.pathname.replace('/rest/v1/', ''), q = u.searchParams, eq = k => q.get(k) == null ? null : String(q.get(k)).replace(/^eq\./, '');
      if (p === 'rpc/is_app_owner') return J(200, w.owners.has(SESSIONS[who]));
      assert.equal(who, SRK, 'tables and the other functions are reached with the service role only');
      const a = body ? JSON.parse(body) : {};
      if (p === 'rpc/ai_credit_take') { if ((w.credits[a.p_uid] || 0) < a.n) return J(200, false); w.credits[a.p_uid] -= a.n; return J(200, true); }
      if (p === 'rpc/ai_credit_give') { w.credits[a.p_uid] = (w.credits[a.p_uid] || 0) + a.n; return J(200, true); }
      if (p === 'rpc/ai_take') return J(200, 'ok');
      if (p === 'rpc/studio_member_uid') return J(200, w.members.has(a.p) || w.owners.has(a.p));
      if (p === 'ai_credits') return J(200, [{ credits: w.credits[eq('uid')] || 0 }]);
      if (p === 'ai_jobs') {
        if (method === 'POST') { const row = Object.assign({ state: 'running', created_at: w.now, rid: null, provider: null, model: null, own: false, ref: null, result: null }, a); w.jobs.push(row); return J(201, [row]); }
        let rows = w.jobs.filter(r => (eq('op') == null || r.op === eq('op')) && (eq('uid') == null || r.uid === eq('uid')) && (eq('rid') == null || r.rid === eq('rid')) && (eq('state') == null || r.state === eq('state')));
        if (method === 'PATCH') { rows.forEach(r => Object.assign(r, a)); return J(200, rows); }
        if (q.get('limit')) rows = rows.slice(0, +q.get('limit'));
        return J(200, q.get('select') && q.get('select') !== '*' ? rows.map(r => Object.fromEntries(q.get('select').split(',').map(k => [k, r[k]]))) : rows);
      }
      return J(404, {});
    }
    if (u.host === 'queue.fal.run') {
      assert.ok(/^Key \S+$/.test(e.auth), 'the marketplace is asked with "Key ..."');
      const no = falGate(falKey(h)); if (no) return no;
      if (method === 'POST') {
        const app = u.pathname.slice(1), id = 'req' + String(++w.n).padStart(4, '0'), root = app.split('/').slice(0, 2).join('/');
        w.fal[id] = { app, input: JSON.parse(body), key: falKey(h), at: 0 };
        if (o.submit) return o.submit(id);
        return J(200, { status: 'IN_QUEUE', request_id: id, response_url: 'https://queue.fal.run/' + root + '/requests/' + id, status_url: 'https://queue.fal.run/' + root + '/requests/' + id + '/status' });
      }
      const m = /\/requests\/(req\d+)(\/status)?$/.exec(u.pathname), job = m && w.fal[m[1]];
      if (!job) return J(404, { detail: 'Request not found' });
      assert.equal(falKey(h), job.key, 'a job is asked about with the key it was started with');
      if (m[2]) { const st = w.steps[Math.min(job.at++, w.steps.length - 1)]; return J(st === 'COMPLETED' ? 200 : 202, { status: st, request_id: m[1] }); }
      if (w.result === 'ok') return J(200, { video: { url: 'https://v3.fal.media/files/made-up/' + m[1] + '.mp4', content_type: 'video/mp4' } });
      if (w.result === 'policy') return J(422, { detail: [{ loc: ['body', 'prompt'], msg: 'Flagged by a content checker. key=' + job.key, type: 'content_policy_violation' }] });
      if (w.result === 'gone') return J(404, { detail: 'Request not found' });
      if (w.result === 'nofile') return J(200, { video: { url: 'http://10.0.0.5/x.mp4' } });
      return J(500, { detail: 'Internal error while running the model', error_type: 'internal_error' });
    }
    if (u.host === 'fal.run') { const no = falGate(falKey(h)); if (no) return no; w.fal.image = { app: u.pathname.slice(1), input: JSON.parse(body), key: falKey(h) }; return J(200, { images: o.noPicture ? [] : [{ url: 'data:image/jpeg;base64,' + Buffer.from('a-made-up-picture').toString('base64'), content_type: 'image/jpeg' }] }); }
    if (u.host === 'v3.fal.media') { assert.equal(e.auth, '', 'no key goes to where the file is'); assert.equal(e.goog, ''); return new Response(MP4, { status: 200, headers: { 'Content-Type': 'video/mp4' } }); }
    if (u.host === 'generativelanguage.googleapis.com') {
      const key = e.goog; assert.ok(key, 'Google is asked with its key in the header');
      if (key !== KEYS.appG && key !== KEYS.ownG) return J(400, { error: { code: 400, message: 'API key not valid. Please pass a valid API key. (' + key + ')', status: 'INVALID_ARGUMENT' } });
      if (u.pathname === '/v1beta/models') return J(200, { models: [{ name: 'models/veo-3.1-fast-generate-preview', supportedGenerationMethods: ['predictLongRunning'] }] });
      if (/:predictLongRunning$/.test(u.pathname)) { const id = 'models/veo-3.1-fast-generate-preview/operations/op' + String(++w.n).padStart(4, '0'); w.veo[id] = { key, at: 0 }; return J(200, { name: id }); }
      if (/\/operations\//.test(u.pathname)) { const id = u.pathname.replace('/v1beta/', ''), job = w.veo[id]; if (!job) return J(404, { error: { message: 'not found' } }); assert.equal(key, job.key);
        return J(200, job.at++ < 1 ? { name: id } : { name: id, done: true, response: { generateVideoResponse: { generatedSamples: [{ video: { uri: 'https://generativelanguage.googleapis.com/v1beta/files/made-up:download?alt=media' } }] } } }); }
      if (/\/files\//.test(u.pathname)) return new Response(MP4, { status: 200, headers: { 'Content-Type': 'video/mp4' } });
      if (/:generateContent$/.test(u.pathname)) return J(200, { candidates: [{ content: { parts: [{ inlineData: { mimeType: 'image/png', data: Buffer.from('a-made-up-google-picture').toString('base64') } }] } }] });
      return J(404, {});
    }
    assert.fail('the function reached out to somewhere unknown: ' + u.origin);
  };
  return w;
}
let HANDLER = null; const ENV = {};
async function fn() {
  if (HANDLER) return HANDLER;
  const had = globalThis.Deno; globalThis.Deno = { env: { get: k => ENV[k] }, serve: h => { HANDLER = h; } };
  await import(url.pathToFileURL(path.join(ROOT, 'supabase/functions/ai-media/index.ts')).href + '?models');
  assert.equal(typeof HANDLER, 'function'); if (had === undefined) { /* the function reads Deno.env on every request: the stand-in stays */ }
  return HANDLER;
}
/* run `work` with the stand-in as the network; every console line the function writes is kept in w.out */
async function withWorld(w, work) {
  for (const k of Object.keys(ENV)) delete ENV[k]; Object.assign(ENV, w.env);
  const h = await fn(), realFetch = globalThis.fetch, real = {};
  for (const k of ['log', 'info', 'warn', 'error', 'debug']) { real[k] = console[k]; console[k] = (...a) => { w.out.push(a.join(' ')); }; }
  globalThis.fetch = w.fetch;
  const call = async (session, body) => { const r = await h(new Request(BASE + '/functions/v1/ai-media', { method: 'POST', headers: Object.assign({ 'content-type': 'application/json', origin: 'https://therealetm.github.io' }, session ? { authorization: 'Bearer ' + session } : {}), body: JSON.stringify(body) })); const text = await r.text(); let j = null; try { j = JSON.parse(text); } catch (e) { } return { status: r.status, j, text }; };
  try { return await work(call); } finally { globalThis.fetch = realFetch; for (const k of Object.keys(real)) console[k] = real[k]; }
}
const video = o => Object.assign({ action: 'video', kind: 'scene', rid: 'abcdefghij0123456789', image: IMG, say: 'Hi, this is my new video.', act: 'sits in the car', pace: 'medium', tone: [], lang: 'en' }, o);
const pic = o => Object.assign({ action: 'image', kind: 'scene', refs: [IMG], nMe: 1, look: 'own', act: 'sits in the car', thing: '', show: false, frame: '' }, o);
const everything = w => JSON.stringify(w.jobs) + '\n' + w.out.join('\n');
const sentTo = (w, key) => [...new Set(w.log.filter(e => (e.auth + e.goog + e.body + e.path).includes(key)).map(e => e.host))];
const ids = r => r.j.models.map(m => m.id + ':' + m.credits + (m.own ? ':own' : ''));

/* ---------------- the list and the price rule ---------------- */
test('one list of models: five, the app\'s own first; credits are worked out from the price, never typed', () => {
  assert.deepEqual(C.MODELS.map(m => [m.id, m.provider, m.name, m.secs, m.usd, m.credits]), [
    ['veo', 'google', 'Veo', 8, 0.8, 20], ['veo-fast', 'fal', 'Veo 3.1 Fast', 8, 1.2, 22], ['veo-lite', 'fal', 'Veo 3.1 Lite', 8, 0.4, 20], ['kling-4', 'fal', 'Kling 4.0', 8, 1.256, 23], ['happy-horse', 'fal', 'Happy Horse 1.1', 8, 1.12, 20]]);
  /* credits = ceil(usd x 1.35 / 0.077), at least 20; Google's stays 20 (the price everyone has been paying) */
  for (const m of C.MODELS) assert.equal(m.credits, m.keep ? 20 : Math.max(20, Math.ceil(m.usd * 1.35 / 0.077 - 1e-9)), m.id);
  assert.deepEqual([C.creditsOf(1.2), C.creditsOf(1.256), C.creditsOf(1.12), C.creditsOf(0.4), C.creditsOf(0.077 * 20 / 1.35), C.creditsOf(3)], [22, 23, 20, 20, 20, 53]);
  assert.equal(C.modelOf('').credits, C.PRICE.video); assert.match(FN, /const VIDEO_PRICE = 20;/); assert.equal(C.PRICE.video, 20);
  /* the first picture: 1 on the app's own road as before; the marketplace's picture model by the same rule, at least 1 */
  assert.equal(C.picCredits('google'), 1); assert.equal(C.picCredits('fal'), Math.max(1, Math.ceil(C.FAL_IMAGE.usd * 1.35 / 0.077 - 1e-9))); assert.equal(C.picCredits('fal'), 2);
  const src = R('studio/remix-core.js'), blk = src.slice(src.indexOf('  var MODELS = ['), src.indexOf('  function picCredits('));
  assert.doesNotMatch(blk, /credits: *\d/, 'no credits number is typed into the list'); assert.match(src, /MODELS\.forEach\(function \(m\) \{ m\.credits = m\.keep \? PRICE\.video : creditsOf\(m\.usd\); \}\);/);
  /* every fact says where it came from: the page's address, and the day it was read */
  for (const m of C.MODELS) { assert.match(m.src, /^https:\/\/(fal\.ai\/models\/|ai\.google\.dev\/)/, m.id); if (m.provider === 'fal') assert.match(m.src, /read 27 Dec 2026/, m.id); }
  assert.match(C.MODELS[0].src, /not verified/, 'Google\'s page could not be opened that night, and the list says so');
  assert.match(C.FAL_IMAGE.src, /^https:\/\/fal\.ai\/models\/fal-ai\/nano-banana-2\/edit/);
  /* a line of at most five words in each language, and nothing ends with a full stop */
  for (const m of C.MODELS) { assert.equal(m.line.length, 3); for (const l of m.line) { assert.ok(l.split(/\s+/).length <= 5, l); assert.doesNotMatch(l, /\.$/); } assert.equal(C.modelLine(m, 'de'), m.line[1]); }
  assert.equal(C.modelOf('nope'), null); assert.equal(C.modelOf(undefined).id, 'veo');
});

test('what a marketplace model is sent: its own field names, 8 seconds, upright, one picture of the person, nothing else', () => {
  const by = id => C.falInput(C.modelOf(id), 'She says hi.', 'QUJD');
  assert.deepEqual(by('veo-fast'), { prompt: 'She says hi.', image_url: 'data:image/jpeg;base64,QUJD', duration: '8s', aspect_ratio: '9:16', resolution: '720p', generate_audio: true });
  assert.deepEqual(by('veo-lite'), { prompt: 'She says hi.', image_url: 'data:image/jpeg;base64,QUJD', duration: '8s', aspect_ratio: '9:16', resolution: '720p', generate_audio: true });
  assert.deepEqual(by('kling-4'), { prompt: 'She says hi.', start_image_url: 'data:image/jpeg;base64,QUJD', duration: 8, resolution: '720p' });
  assert.deepEqual(by('happy-horse'), { prompt: 'She says hi.', image_url: 'data:image/jpeg;base64,QUJD', duration: 8, resolution: '720p' });
  assert.equal(C.falInput(C.modelOf('veo'), 'x', 'QUJD'), null);
  assert.deepEqual(Object.keys(C.falImageInput('p', ['QQ==', 'Qg=='])), ['prompt', 'image_urls', 'aspect_ratio', 'output_format', 'resolution', 'num_images', 'sync_mode']); assert.equal(C.falImageInput('p', ['QQ==', 'Qg==']).image_urls.length, 2);
  /* the key only goes to the marketplace's own addresses, a file only comes from a named https host */
  assert.equal(C.falUrl('https://queue.fal.run/fal-ai/veo3.1/requests/abc/status'), 'https://queue.fal.run/fal-ai/veo3.1/requests/abc/status');
  for (const u of ['http://queue.fal.run/x', 'https://queue.fal.run:8443/x', 'https://fal.run.evil.example/x', 'https://evilfal.run/x', 'https://user@queue.fal.run/x', 'nonsense', '']) assert.equal(C.falUrl(u), '', u);
  assert.ok(C.fileUrl('https://v3.fal.media/files/a.mp4')); for (const u of ['http://v3.fal.media/a.mp4', 'https://10.0.0.5/a.mp4', 'https://localhost/a.mp4', 'https://box.internal/a.mp4', 'https://[::1]/a.mp4']) assert.equal(C.fileUrl(u), '', u);
  /* the server uses the addresses the marketplace answered with, checked; it never builds one */
  assert.match(FN, /RC\.falUrl\(/); assert.doesNotMatch(FN, /\/requests\//, 'no address of a job is put together by hand');
});

test('which models are on: by the keys there are, in the list\'s order; the choice survives or falls back, said once', () => {
  const on = (have, off) => C.modelsOn(have, off).map(m => m.id + (m.own ? ':own' : ''));
  assert.deepEqual(on({ google: 'app' }), ['veo']); assert.deepEqual(on({ google: 'app', fal: 'app' }), ['veo', 'veo-fast', 'veo-lite', 'kling-4', 'happy-horse']);
  assert.deepEqual(on({ google: 'app', fal: 'own' }), ['veo', 'veo-fast:own', 'veo-lite:own', 'kling-4:own', 'happy-horse:own']); assert.deepEqual(on({}), []);
  assert.deepEqual(on({ google: 'app', fal: 'app' }, ['kling-4', 'veo']), ['veo-fast', 'veo-lite', 'happy-horse']); assert.deepEqual(on({ google: 'own', fal: 'own' }, ['kling-4', 'veo']).length, 5, 'the owner\'s switch is for the app\'s key only');
  /* what the phone believes of the server\'s answer: known models only, once each, numbers as numbers */
  const inn = C.modelsIn([{ id: 'veo', credits: 20, picture: 1 }, { id: 'veo' }, { id: 'made-up' }, null, 'x', { id: 'kling-4', credits: 23, picture: 2, own: true, name: '<b>x</b>' }]);
  assert.deepEqual(inn.map(m => [m.id, m.name, m.own]), [['veo', 'Veo', false], ['kling-4', 'Kling 4.0', true]]); assert.deepEqual(C.modelsIn('x'), []);
  assert.deepEqual([C.modelPick(inn, 'kling-4').m.id, C.modelPick(inn, 'kling-4').lost], ['kling-4', false]); assert.deepEqual([C.modelPick(inn, 'happy-horse').m.id, C.modelPick(inn, 'happy-horse').lost], ['veo', true]); assert.deepEqual([C.modelPick(inn, '').m.id, C.modelPick(inn, '').lost], ['veo', false]);
  assert.deepEqual(C.priceOf(inn[1], { picture: 1, video: 20 }), { picture: 0, video: 0, own: true }); assert.deepEqual(C.priceOf(null, { picture: 1, video: 20 }), { picture: 1, video: 20 });
  assert.deepEqual(C.genCost({ pics: 2, vids: 2 }, C.priceOf({ picture: 2, credits: 23 }, {}), false), { pictures: 4, videos: 46, total: 50 }); assert.equal(C.genCost({ pics: 2, vids: 2 }, C.priceOf(inn[1], {}), false).total, 0);
  assert.match(fnBody(UI, 'settleModel'), /c\.model = ''; saveComp\(\); MSG = t\('mBack', \{m: was \? was\.name : '', d: r\.m\.name\}\);/);
  assert.deepEqual(C.TX.mBack, ['{m} is not on any more. Back to {d}.', '{m} ist nicht mehr an. Zurück zu {d}.', '{m} ya no está activo. De vuelta a {d}.']);
});

test('a key of the person\'s own: looked at loosely, and taken out of anything a provider says', () => {
  assert.equal(C.ownKey('fal', '  fal-test-key-not-real:secretpart12345 '), 'fal-test-key-not-real:secretpart12345'); assert.equal(C.ownKey('google', 'google-test-key-not-real-1234'), 'google-test-key-not-real-1234');
  for (const v of ['short', 'has spaces in it and is long enough', 'x'.repeat(201), 12345678901234567890, null, { a: 1 }, 'line\nbreak-line-break-line-break']) assert.equal(C.ownKey('fal', v), '');
  assert.equal(C.ownKey('other', 'fal-test-key-not-real:secretpart12345'), ''); assert.deepEqual(C.OWN, ['fal', 'google']);
  const said = C.noKey('Invalid key fal-test-key-not-real:secretpart12345, id fal-test-key-not-real, secret secretpart12345.', 'fal-test-key-not-real:secretpart12345');
  assert.equal(said, 'Invalid key [key], id [key], secret [key].'); assert.equal(C.noKey('fine', ''), 'fine');
});

/* ---------------- the server, running ---------------- */
test('server `models`: what is on for this person, by the keys; members and the owner only; it asks nobody and takes nothing', async () => {
  let w = world();
  await withWorld(w, async call => {
    assert.deepEqual(ids(await call('session-lena', { action: 'models' })), ['veo:20', 'veo-fast:22', 'veo-lite:20', 'kling-4:23', 'happy-horse:20']);
    assert.deepEqual(ids(await call('session-tom', { action: 'models' })).length, 5);
    assert.deepEqual(ids(await call('session-lena', { action: 'models', own: { fal: KEYS.own } })), ['veo:20', 'veo-fast:22:own', 'veo-lite:20:own', 'kling-4:23:own', 'happy-horse:20:own']);
    const a = await call('session-ana', { action: 'models' }); assert.deepEqual([a.status, a.j], [403, { error: 'members_only' }]); assert.equal((await call('', { action: 'models' })).status, 401);
    assert.equal(w.log.filter(e => e.host !== 'db.example').length, 0, 'no provider is asked'); assert.equal(w.credits[LENA], 100); assert.equal(w.out.length, 0);
  });
  w = world({ env: { FAL_KEY: '' } });
  await withWorld(w, async call => { assert.deepEqual(ids(await call('session-lena', { action: 'models' })), ['veo:20']); assert.deepEqual(ids(await call('session-lena', { action: 'models', own: { fal: KEYS.own } })).length, 5); });
  w = world({ env: { FAL_KEY: '', GEMINI_API_KEY: '' } });
  await withWorld(w, async call => assert.deepEqual((await call('session-lena', { action: 'models' })).j, { ok: true, models: [], off: [] }));   /* updated 29 Dec 2026 (DECISIONS.md "29 Dec 2026: Make a video: always a way that works"). Before: { ok: true, models: [] }; `off` is what the server last saw refused on the app's key (none here) */
  w = world({ env: { AI_MODELS_OFF: 'kling-4, veo-lite' } });
  await withWorld(w, async call => { assert.deepEqual(ids(await call('session-lena', { action: 'models' })), ['veo:20', 'veo-fast:22', 'happy-horse:20']);
    const r = await call('session-lena', video({ model: 'kling-4' })); assert.deepEqual([r.status, r.j.error, w.credits[LENA], w.jobs.length], [503, 'not_configured', 100, 0], 'a switched-off model takes nothing and asks nobody'); });
});

test('server: a request that names no model and sends no key is what it always was', async () => {
  const w = world();
  await withWorld(w, async call => {
    const r = await call('session-lena', video({})); assert.equal(r.status, 200); assert.match(r.j.op, /^veo\/[0-9a-f]{32}$/); assert.match(r.j.op, /^[A-Za-z0-9/_.-]{3,300}$/); assert.equal(w.credits[LENA], 80);
    assert.deepEqual([w.jobs[0].provider, w.jobs[0].model, w.jobs[0].own, w.jobs[0].paid, w.jobs[0].rid], ['google', 'veo', false, 20, 'abcdefghij0123456789']);
    assert.deepEqual((await call('session-lena', { action: 'video_status', op: r.j.op })).j, { ok: true, done: false });
    const s = await call('session-lena', { action: 'video_status', op: r.j.op }); assert.ok(Buffer.from(s.j.video, 'base64').equals(MP4)); assert.equal(w.jobs[0].state, 'done');
    const p = await call('session-lena', pic({})); assert.equal(p.j.mime, 'image/png'); assert.equal(w.credits[LENA], 79);
    assert.deepEqual([...new Set(w.log.filter(e => e.host !== 'db.example').map(e => e.host))], ['generativelanguage.googleapis.com'], 'only Google, only with the app\'s key'); assert.deepEqual(sentTo(w, KEYS.app), []);
    /* a job from before that night (named after Google's own job, no provider written) is still fetched */
    w.veo['models/veo-3.1-fast-generate-preview/operations/old1'] = { key: KEYS.appG, at: 1 }; w.jobs.push({ op: 'models/veo-3.1-fast-generate-preview/operations/old1', uid: LENA, paid: 20, state: 'running', created_at: w.now, rid: null });
    const o = await call('session-lena', { action: 'video_status', op: 'models/veo-3.1-fast-generate-preview/operations/old1' }); assert.ok(o.j.done && o.j.video);
    const c = await call('session-lena', { action: 'credits' }); assert.deepEqual([c.j.picture, c.j.video], [1, 20]);
  });
});

test('server, second provider: the row is written before the provider is asked; queue, progress, done; the file comes through the server', async () => {
  const w = world();
  await withWorld(w, async call => {
    const r = await call('session-lena', video({ model: 'kling-4' })); assert.equal(r.status, 200); assert.match(r.j.op, /^fal\/[0-9a-f]{32}$/); assert.equal(w.credits[LENA], 77, 'that model\'s price');
    const iRow = w.log.findIndex(e => e.host === 'db.example' && e.method === 'POST' && /ai_jobs/.test(e.path)), iAsk = w.log.findIndex(e => e.host === 'queue.fal.run'); assert.ok(iRow > 0 && iRow < iAsk);
    const sub = w.log[iAsk]; assert.equal(sub.path, '/kling/v4/image-to-video'); assert.deepEqual(Object.keys(JSON.parse(sub.body)), ['prompt', 'start_image_url', 'duration', 'resolution']); assert.equal(sub.auth, 'Key ' + KEYS.app);
    assert.deepEqual([w.jobs[0].provider, w.jobs[0].model, w.jobs[0].own, w.jobs[0].paid], ['fal', 'kling-4', false, 23]);
    assert.equal(w.jobs[0].ref, 'https://queue.fal.run/kling/v4/requests/req0001/status'); assert.equal(w.jobs[0].result, 'https://queue.fal.run/kling/v4/requests/req0001', 'the addresses the marketplace answered with');
    assert.deepEqual((await call('session-lena', { action: 'video_find', rid: 'abcdefghij0123456789' })).j, { ok: true, op: r.j.op });
    for (let i = 0; i < 2; i++) assert.deepEqual((await call('session-lena', { action: 'video_status', op: r.j.op })).j, { ok: true, done: false });
    const s = await call('session-lena', { action: 'video_status', op: r.j.op }); assert.deepEqual([s.j.done, s.j.mime], [true, 'video/mp4']); assert.ok(Buffer.from(s.j.video, 'base64').equals(MP4));
    assert.doesNotMatch(s.text, /fal\.media|fal\.run/, 'the phone is never handed a provider address'); assert.equal(w.jobs[0].state, 'done'); assert.equal(w.credits[LENA], 77);
    assert.equal((await call('session-ana', { action: 'video_status', op: r.j.op })).status, 404, 'only the person whose job it is');
    assert.deepEqual(sentTo(w, KEYS.app), ['queue.fal.run']); assert.equal(w.out.length, 0);
    const t = await call('session-tom', video({ model: 'kling-4', rid: 'tttttttttt0123456789' })); assert.equal(t.status, 200); assert.equal(w.jobs[1].paid, 0, 'the owner is free');
  });
});

test('server, second provider: finished but failed, refused key, no money, no key, no credits: the credits come back once, or were never taken', async () => {
  for (const result of ['policy', 'error', 'gone', 'nofile']) {
    const w = world({ result, steps: ['COMPLETED'] });
    await withWorld(w, async call => {
      const r = await call('session-lena', video({ model: 'happy-horse' })); assert.equal(w.credits[LENA], 80);
      const s = await call('session-lena', { action: 'video_status', op: r.j.op }); assert.deepEqual([s.status, s.j.done, s.j.failed], [200, true, true], result); assert.equal(w.credits[LENA], 100, result);
      const s2 = await call('session-lena', { action: 'video_status', op: r.j.op }); assert.deepEqual(s2.j, { ok: true, done: true, failed: true }); assert.equal(w.credits[LENA], 100, 'given back once');
      assert.ok(!s.text.includes(KEYS.app), 'the key is cleaned out of what the provider said'); if (result === 'policy') assert.match(s.j.why, /key=\[key\]/);
    });
  }
  for (const key of [KEYS.bad, KEYS.broke]) for (const who of ['session-lena', 'session-tom']) {
    const w = world({ env: { FAL_KEY: key } });
    await withWorld(w, async call => { const r = await call(who, video({ model: 'veo-lite' })); assert.deepEqual([r.status, r.j.error], [503, 'no_quota']); assert.equal(w.credits[LENA], 100); assert.equal(w.jobs[0].state, 'failed');
      assert.equal('detail' in r.j, who === 'session-tom', 'only the owner reads the provider\'s words'); assert.ok(!r.text.includes(key)); assert.ok(!everything(w).includes(key)); });
  }
  let w = world({ env: { FAL_KEY: '' } });
  await withWorld(w, async call => { const r = await call('session-lena', video({ model: 'veo-fast' })); assert.deepEqual([r.status, r.j.error, w.credits[LENA], w.jobs.length, w.log.filter(e => e.host !== 'db.example').length], [503, 'not_configured', 100, 0, 0]); });
  w = world(); w.credits[LENA] = 10;
  await withWorld(w, async call => { const r = await call('session-lena', video({ model: 'kling-4' })); assert.deepEqual([r.status, r.j.error, w.credits[LENA], w.jobs.length], [402, 'credits', 10, 0]); });
  w = world({ submit: () => { throw new TypeError('fetch failed'); } });
  await withWorld(w, async call => { const r = await call('session-lena', video({ model: 'veo-fast' })); assert.equal(r.status, 502); assert.equal(w.credits[LENA], 100); assert.equal(w.jobs[0].state, 'failed'); });
  w = world();
  await withWorld(w, async call => { const r = await call('session-lena', video({ model: 'nope' })); assert.deepEqual([r.status, r.j.error, w.credits[LENA]], [400, 'bad_request', 100]); });
});

test('server, your own key: nothing is taken, the key is in no row, no log line and no answer, and only the provider gets it', async () => {
  const w = world({ env: { FAL_KEY: '' } });   /* the server has no marketplace key at all */
  await withWorld(w, async call => {
    const r = await call('session-lena', video({ model: 'veo-fast', own: { fal: KEYS.own } })); assert.equal(r.status, 200); assert.equal(w.credits[LENA], 100);
    assert.deepEqual([w.jobs[0].own, w.jobs[0].paid, w.jobs[0].provider], [true, 0, 'fal']); assert.deepEqual(Object.keys(w.jobs[0]).sort(), ['created_at', 'model', 'op', 'own', 'paid', 'provider', 'ref', 'result', 'rid', 'state', 'uid']);
    const no = await call('session-lena', { action: 'video_status', op: r.j.op }); assert.deepEqual([no.status, no.j.error], [401, 'own_key'], 'asked about without the key'); assert.equal(w.jobs[0].state, 'running', 'the job is not lost by that');
    assert.equal((await call('session-lena', { action: 'video_status', op: r.j.op, own: { google: KEYS.ownG } })).status, 401, 'a key for another provider is no key for this one');
    let s; for (let i = 0; i < 3; i++) s = await call('session-lena', { action: 'video_status', op: r.j.op, own: { fal: KEYS.own } }); assert.ok(s.j.done && Buffer.from(s.j.video, 'base64').equals(MP4)); assert.equal(w.credits[LENA], 100);
    const p = await call('session-lena', pic({ model: 'veo-fast', own: { fal: KEYS.own } })); assert.equal(p.status, 200); assert.equal(w.credits[LENA], 100); assert.equal(w.fal.image.key, KEYS.own); assert.equal(w.fal.image.app, 'fal-ai/nano-banana-2/edit');
    assert.deepEqual(sentTo(w, KEYS.own), ['queue.fal.run', 'fal.run']); assert.ok(!everything(w).includes(KEYS.own) && !everything(w).includes('secretpart12345'));
    assert.ok(!w.log.some(e => e.host === 'db.example' && (e.body + e.path + e.auth).includes('secretpart12345')), 'it never reaches the database');
    assert.ok(![r, no, s, p].some(x => x.text.includes('secretpart12345')), 'and never comes back');
    const g = await call('session-lena', video({ own: { google: KEYS.ownG }, rid: 'yyyyyyyyyy0123456789' })); assert.equal(g.status, 200); assert.equal(w.credits[LENA], 100); assert.equal(w.jobs[1].own, true); assert.ok(!everything(w).includes(KEYS.ownG)); assert.deepEqual(sentTo(w, KEYS.appG), [], 'Google\'s own key of the app is not touched either');
  });
});

test('server: the person\'s key and the app\'s key never mix, in either direction; no key is no key; not for people who are no members', async () => {
  let w = world();
  await withWorld(w, async call => {
    const r = await call('session-lena', video({ model: 'veo-fast', own: { fal: KEYS.own } })); assert.deepEqual(sentTo(w, KEYS.app), [], 'the app has a key and it is not used'); assert.equal(w.credits[LENA], 100);
    const s = await call('session-lena', { action: 'video_status', op: r.j.op }); assert.equal(s.status, 401); assert.deepEqual(sentTo(w, KEYS.app), [], 'never a quiet fall back to the app\'s key');
    const r2 = await call('session-lena', video({ model: 'veo-fast', rid: 'zzzzzzzzzz0123456789' })); assert.equal(w.credits[LENA], 78);
    const s2 = await call('session-lena', { action: 'video_status', op: r2.j.op, own: { fal: KEYS.own } }); assert.deepEqual(s2.j, { ok: true, done: false });
    assert.equal(w.log.filter(e => e.host === 'queue.fal.run' && e.auth.includes(KEYS.own) && /req0002/.test(e.path)).length, 0, 'a job on the app\'s key is asked about with the app\'s key, whatever the request carries');
    const rows = w.jobs.length;
    for (const bad of ['short', 'has spaces in it and is long enough', 12345, { a: 1 }, 'x'.repeat(300)]) { const b = await call('session-lena', video({ model: 'veo-fast', own: { fal: bad } })); assert.deepEqual([b.status, b.j.error], [401, 'own_key']); }
    assert.equal(w.credits[LENA], 78); assert.equal(w.jobs.length, rows, 'something that is no key never becomes "use the app\'s"');
    const a = await call('session-ana', video({ model: 'veo-fast', own: { fal: KEYS.own } })); assert.deepEqual([a.status, a.j.error, w.credits[ANA]], [403, 'members_only', 100]);
  });
  for (const [key, status, error] of [[KEYS.bad, 401, 'own_key'], [KEYS.broke, 402, 'own_money']]) {
    w = world();
    await withWorld(w, async call => { const r = await call('session-lena', video({ model: 'kling-4', own: { fal: key } })); assert.deepEqual([r.status, r.j], [status, { error }], 'one plain reason, none of the provider\'s words');
      assert.equal(w.credits[LENA], 100); assert.equal(w.jobs[0].state, 'failed'); assert.deepEqual(sentTo(w, KEYS.app), []); assert.equal(w.out.length, 0); assert.ok(!everything(w).includes(key)); });
  }
  w = world();
  await withWorld(w, async call => { const r = await call('session-lena', pic({ own: { google: 'google-refused-key-not-real-000' } })); assert.deepEqual([r.status, r.j], [401, { error: 'own_key' }]); assert.equal(w.credits[LENA], 100); assert.equal(w.out.length, 0); });
});

test('server, by its text: the key is read in one place, never written or logged; the picture follows the video\'s model', () => {
  assert.equal((FN.match(/b\.own\b/g) || []).length <= 6, true, 'few places look at what the phone sent');
  const way = FN.slice(FN.indexOf('const sentKey = '), FN.indexOf('function off('));
  assert.match(way, /RC\.ownKey\(provider, /); assert.match(way, /return \{ stop: "own_key", status: 401 \};/); assert.match(way, /return \{ stop: "members_only", status: 403 \};/);
  /* four log lines in the whole function: none on a person's own key, and the marketplace's words are cleaned of the app's key first */
  const logs = FN.split('\n').filter(l => /console\.[a-z]+\(/.test(l)); assert.equal(logs.length, 4);
  for (const l of logs) assert.ok(/way\.own\) \{[^\n]*break; \}|way && way\.own && !r\.ok/.test(FN.split('\n')[FN.split('\n').indexOf(l) - 1] + FN.split('\n')[FN.split('\n').indexOf(l) - 2]) || /if \(!no && !way\.own\) console\.error|if \(!way\.own\) console\.error/.test(l), l.trim().slice(0, 80));
  for (const l of logs.filter(l => /"fal"/.test(l))) assert.match(l, /RC\.noKey\(t, way\.key\)/);
  assert.doesNotMatch(FN, /JSON\.stringify\([^\n]*(way\.key|b\.own)/, 'nothing that is written down holds the key');
  assert.match(FN, /if \(b\.own && !\/\^\[a-z_\]\{2,24\}\$\/\.test\(msg\)\) return out\(req, 502, \{ error: "ai_failed" \}\);/, 'with an own key in the request, no sentence something threw goes back');
  const img = FN.slice(FN.indexOf('if (b.action === "image")'), FN.indexOf('if (b.action === "video")'));
  assert.match(img, /const vm: Model \| null = kind === "scene" \? RC\.modelOf\(b\.model\) : RC\.modelOf\(""\);/); assert.match(img, /falImage\(/);
  assert.match(FN, /const appKey = \(provider: string\) => Deno\.env\.get\(provider === "fal" \? "FAL_KEY" : "GEMINI_API_KEY"\) \|\| "";/); assert.match(FN, /Deno\.env\.get\("AI_MODELS_OFF"\)/);
  assert.match(FN, /const JOB_GRACE = 180_000;/); assert.match(FN, /const JOB_OLD = 2 \* 3_600_000;/);
});

test('the database: five more columns for a job, none of them a key; row security stays on with no policy; safe to run twice', () => {
  const SQL = R('supabase/tx/ai_jobs_provider_20261227.sql'), CHK = R('supabase/tx/ai_jobs_provider_check_20261227.sql'), code = SQL.replace(/--[^\n]*/g, '');
  for (const c of ['provider text', 'model text', 'own boolean not null default false', 'ref text', 'result text']) assert.match(code, new RegExp('add column if not exists ' + c));
  assert.doesNotMatch(code, /\b(drop|delete|update|insert|grant|policy|key|secret|token)\b/i);
  assert.doesNotMatch(CHK.replace(/--[^\n]*/g, ''), /\b(insert|update|delete|create|drop|alter|grant)\b\s/i);
  for (const a of ['the_five_columns_are_there', 'own_is_yes_or_no_and_starts_as_no', 'old_rows_need_nothing', 'no_column_could_hold_a_key', 'row_security_still_on', 'still_no_policies', 'nothing_granted_to_the_phone']) assert.ok(CHK.includes(' as ' + a), a);
});

/* ---------------- the phone ---------------- */
test('the phone keeps a key in one place, on this phone only, and puts it only into the request that needs it', () => {
  assert.match(AM, /var OWNKEY = 'lowi\.studio\.ownkey\.v1';/); assert.equal((AM.match(/lowi\.studio\.ownkey\.v1/g) || []).length >= 1, true);
  for (const [f, src] of [['studio/remix.js', UI], ['studio/own-key.js', OK], ['studio/home.js', HOME]]) assert.doesNotMatch(src.replace(/\/\*[\s\S]*?\*\//g, ''), f === 'studio/own-key.js' ? /localStorage|ownkey\.v1/ : /ownkey\.v1/, f + ' never reads or writes the key itself');
  assert.doesNotMatch(R('account-sync-core.js'), /ownkey/, 'it is in no backup');
  assert.doesNotMatch(R('account-sync-core.js'), /'lowi\.studio\.'/, 'and no rule sweeps the Studio\'s keys into one');
  const wo = fnBody(AM, 'withOwn');
  assert.match(wo, /if \(want === false\) return o;/, 'a tap that was priced in credits never carries a key');
  assert.match(wo, /throw new Error\('own_key'\)/, 'a tap that was priced at 0 never goes out without one');
  assert.doesNotMatch(AM, /console\.[a-z]+\(/); assert.doesNotMatch(OK, /console\.[a-z]+\(|fetch\(|XMLHttpRequest/, 'the page asks no server and logs nothing');
  assert.match(OK, /var ok = o\.set\(p, f\.value\); f\.value = '';/, 'the field is emptied at once'); assert.doesNotMatch(OK, /\.value = [^'][^;]*(tail|keys|own\(\)\.)/);
  assert.match(R('studio/remix.css'), /\.ok-field\{[^}]*-webkit-text-security:disc/, 'what is typed is shown as dots');
  /* an entry on the phone remembers which model and whether it runs on the person's key: yes or no, never the key */
  const d = C.revive({ id: 'rx1', kind: 'gen', mode: 'video', stage: 'done', model: 'kling-4', own: true, n: 1, scenes: [{ say: 'Hi there you.', act: 'x', pic: 'ok', vid: 'ok' }] });
  assert.deepEqual([d.model, d.own], ['kling-4', true]); const e = C.revive({ id: 'rx2', kind: 'gen', mode: 'video', stage: 'done', own: 'fal-test-key-not-real:secretpart12345', model: 'nope', n: 1, scenes: [{ say: 'Hi there you.', act: 'x', pic: 'ok', vid: 'ok', own: 'fal-test-key-not-real:secretpart12345' }] });
  assert.ok(e); assert.ok(!JSON.stringify(e).includes('not-real'), 'anything else in those places is dropped'); assert.equal(e.model, undefined);
});

test('the screen: a chip only with more than one model; the number beside send is what the tap takes; every tap fixes its model', () => {
  const bar = fnBody(UI, 'barHTML');
  assert.match(bar, /many = models\(\)\.length > 1/); assert.match(bar, /var pick = many && m \? '<button type="button" class="rx-model" data-rx="model"/);
  assert.match(bar, /CR && CR\.own \? '<button type="button" class="rx-price is-own" data-rx="key" aria-label="' \+ esc\(t\('gPriceOwn'\)\) \+ '">' \+ IC\.key \+ '<b>' \+ cost\.total \+ '<\/b><\/button>'/);
  assert.match(fnBody(UI, 'models'), /return BASE && ML \? ML : \[\];/, 'until both the credits and the models are known the screen is what it was');
  assert.match(fnBody(UI, 'reprice'), /CR\.picture = p\.picture; CR\.video = p\.video; if \(p\.own\) CR\.own = true;/);
  assert.match(fnBody(UI, 'setRoad'), /if \(m\) d\.model = m\.id; else delete d\.model; if \(m && m\.own\) d\.own = true; else delete d\.own;/);
  for (const f of ['start', 'contGo', 'retry', 'remake']) assert.match(fnBody(UI, f), /setRoad\(d\)/, f + ' uses the model chosen now');
  assert.match(fnBody(UI, 'modelHTML'), /C\.genCost\(plan, C\.priceOf\(m, BASE\), false\)\.total/, 'a row says the number that will stand beside send');
  assert.match(fnBody(UI, 'pageModel'), /if \(models\(\)\.length > 1\) page\('model', null, modelHTML\(\)\);/);
  /* found in the walk of this change (it was on main): the progress words of the cut were written into the turning spinner, so the
     letters flew across the screen. They go into the line's own text now. */
  assert.match(UI, /card\.querySelector\('\.rx-now span:not\(\.rx-spin\)'\)/); assert.doesNotMatch(UI, /querySelector\('\.rx-now span'\)/);
  assert.match(fnBody(UI, 'open'), /loadML\(\);/); assert.doesNotMatch(UI, /setInterval\([^\n]*loadML/, 'asked when the screen opens, not by itself');
  assert.match(CSS, /\.rx-model\{[^}]*min-height:44px/); assert.match(CSS, /\.rx-mrow\{[^}]*min-height:(4[4-9]|[5-9]\d)px/);
  assert.match(fnBody(UI, 'comp'), /model/); assert.match(UI, /lowi\.studio\.remix\.comp\.v1/);
  /* a refused key: said plainly, with one tap to the page */
  assert.deepEqual(C.TX.fOwnKey, ['Your own key did not work. Nothing was taken. Check it under “Your own key”.', 'Dein eigener Schlüssel hat nicht funktioniert. Es wurde nichts abgezogen. Prüf ihn unter „Dein eigener Schlüssel“.', 'Tu propia clave no funcionó. No se cobró nada. Revísala en «Tu propia clave».']);
  assert.equal(C.failLine('ownKey', 'en', false, 'fal'), C.TX.fOwnKey[0]); assert.match(fnBody(UI, 'cardHTML'), /code === 'ownKey' \? '<button type="button" class="ld-btn ld-btn--glass" data-rx="key">'/);
});

test('the page "Your own key": one row under AI credits, the words in three languages, Save above the keyboard, nothing by itself', () => {
  assert.match(HOME, /var OK = W\.StudioOwnKey; if \(OK && OK\.open\) rows \+= row\('pkey', 'pkey', OK\.title\(\), OK\.sub\(\)\);/); assert.match(HOME, /if \(k === 'pkey'\) return W\.StudioOwnKey && W\.StudioOwnKey\.open\(\);/);
  assert.deepEqual(C.TX.keyT, ['Your own key', 'Dein eigener Schlüssel', 'Tu propia clave']);
  assert.deepEqual(C.TX.keyS, ['Make videos on your own account, without credits', 'Videos über dein eigenes Konto machen, ohne Credits', 'Crea vídeos con tu propia cuenta, sin créditos']);
  assert.equal(C.TX.keySafe[0], 'Kept on this phone only. Anyone with your key can spend your money there: treat it like a password.');
  assert.deepEqual([C.TX.keyOn[0], C.TX.keyOff[0], C.TX.keyBad[0]], ['On', 'Not set', 'Refused by the provider']);
  for (const k of Object.keys(C.TX).filter(k => /^(key[A-Z]|m[A-Z]|fOwn|gPriceOwn)/.test(k))) { const v = C.TX[k]; assert.equal(v.length, 3, k); for (const s of v) assert.ok(typeof s === 'string' && s.trim(), k); if (!/^(mRow|mRowA|keyFal|mFree)$/.test(k)) assert.ok(new Set(v).size >= 2, k + ' is translated'); }
  for (const k of ['keyLead', 'keyMoney', 'keyHow', 'keyStep1', 'keyStep2', 'keyStep3', 'keySafe', 'keyPaste', 'keySave', 'keyRemove', 'keyMember', 'keyJoin', 'keyEmpty']) assert.ok(OK.includes("'" + k + "'"), k + ' is on the page');
  assert.match(OK, /data-ok="save" data-kb-send aria-disabled="true"/, 'Save is never switched off for real, so the keyboard helper lifts it with its field');
  assert.match(CSS, /html\.kb-open \.ok-page \.st-pg-b\{padding-bottom:calc\(16px \+ var\(--kb-h,0px\)\)\}/); assert.match(CSS, /\.ok-field\{[^}]*height:48px[^}]*font-size:16px/, 'no zoom on focus, 44 px and more to tap');
  assert.match(OK, /if \(shut\(\)\) return W\.StudioMember\.sheet\('ai'\);/); assert.match(OK, /if \(k === 'join'\) return W\.StudioMember && W\.StudioMember\.sheet\('ai'\);/);
  assert.doesNotMatch(OK, /setTimeout\([^\n]*open\(|DOMContentLoaded[^\n]*open\(/, 'it opens on a tap only');
  assert.match(HTML, /<script src="remix\.js\?v=\d+"><\/script>\n(<!--[^\n]*-->\n)?<script src="own-key\.js\?v=1"><\/script>/);
  assert.doesNotMatch(OK + UI.slice(UI.indexOf('function modelHTML'), UI.indexOf('function pageKey')), /assistant|chatbot/i);
});

test('no file of this change ends with a blank line, and none holds something that looks like a real key', () => {
  const files = ['studio/remix-core.js', 'studio/remix.js', 'studio/remix.css', 'studio/own-key.js', 'studio/ai-media.js', 'studio/ai-use.js', 'studio/home.js', 'studio/index.html', 'supabase/functions/ai-media/index.ts', 'supabase/functions/ai-media/remix-core.ts', 'supabase/functions/studio-mcp/remix-core.ts',
    'supabase/tx/ai_jobs_provider_20261227.sql', 'supabase/tx/ai_jobs_provider_check_20261227.sql', 'tests/studio-models-20261227.test.cjs'];
  for (const f of files) { const s = R(f); assert.ok(s.endsWith('\n') && !s.endsWith('\n\n'), f); assert.doesNotMatch(s, /[ \t]\n/, f + ' has no trailing spaces');
    assert.doesNotMatch(s, /AIza[0-9A-Za-z_-]{30,}|\b[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}:[0-9a-f]{32}\b|sk-[A-Za-z0-9]{20,}/, f); }
  for (const k of Object.values(KEYS)) assert.match(k, /not-real/);
});
