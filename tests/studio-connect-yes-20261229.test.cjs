'use strict';
/* 29 Dec 2026 (afternoon): "Connect your AI" by one Yes (DECISIONS.md "29 Dec 2026: Connect your AI: one Yes, then for good").
   Emmanuel: "One time, yes, this is my agent, and then it has access forever ... takes no work for the user."
   An assistant asks at one public address, the person says Yes once in the Studio, and only then the assistant is handed its own
   key. Checked here: the rules that need no server (studio/connect-core.js), the real function file against a stand-in database
   that behaves as supabase/tx/studio_connect_yes_20261229.sql says, the SQL's own guards, and the page. The SQL itself was run
   in a throwaway PostgreSQL with the function file and the standard's client library (TESTING.md); that run is not part of this file.
   Fixture people only: Lena is a member, Ana is not. */
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path'), crypto = require('crypto'), url = require('url');
const ROOT = path.join(__dirname, '..'), R = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const CC = require('../studio/connect-core.js');
const UI = R('studio/connect.js'), CSS = R('studio/connect.css'), FN = R('supabase/functions/studio-mcp/index.ts'), SQL = R('supabase/tx/studio_connect_yes_20261229.sql'), HOP = R('studio/connect/index.html'), AI = R('ai/index.html');
const BASE = 'https://db.example', F = BASE + '/functions/v1/studio-mcp', SRK = 'service-role-key', ANON = 'anon-key';
const LENA = '11111111-1111-4111-8111-111111111111', ANA = '33333333-3333-4333-8333-333333333333', SESSIONS = { 'session.lena.x': LENA, 'session.ana.x': ANA };
const sha = t => crypto.createHash('sha256').update(t).digest('hex'), HEX = /^[0-9a-f]{64}$/;

/* ---------------- the rules that need no server ---------------- */
test('one address, many doors: the bare address, a link with its key, and the open doors of one Yes', () => {
  const d = p => CC.doorOf('/functions/v1/studio-mcp' + p).door;
  assert.equal(d(''), 'app'); assert.equal(d('/' + 'A'.repeat(43)), 'link');
  assert.deepEqual(['/register', '/pair', '/token', '/ask', '/wait', '/connect', '/jwks'].map(d), ['register', 'pair', 'token', 'ask', 'wait', 'help', 'jwks']);
  assert.equal(d('/.well-known/oauth-protected-resource'), 'wk-res'); assert.equal(d('/.well-known/oauth-authorization-server'), 'wk-as'); assert.equal(d('/.well-known/openid-configuration'), 'wk-as');
  for (const p of ['/pair/x', '/.well-known/other', '/nope', '/.well-known/openid-configuration/x', '/constructor', '/toString']) assert.equal(d(p), 'none', p);
  assert.equal(CC.fnUrl(BASE + '/'), F); assert.equal(CC.PAGE, 'https://lowispike.com/studio/connect/'); assert.equal(CC.SHORT, 'https://lowispike.com/ai');
});

test('the code a person reads: 8 characters nobody mixes up, typed any way they like', () => {
  for (let i = 0; i < 200; i++) { const c = CC.codeFrom(crypto.randomBytes(8)); assert.match(c, /^[A-HJ-KM-NP-Z2-9]{8}$/, c); assert.equal(CC.codeNorm(c), c); }
  assert.equal(CC.codeShow('ABCDEFGH'), 'ABCD-EFGH'); assert.equal(CC.codeNorm('abcd-efgh'), 'ABCDEFGH'); assert.equal(CC.codeNorm(' ab cd ef gh '), 'ABCDEFGH');
  for (const bad of ['', 'ABCDEFG', 'ABCDEFGHJ', 'ABCD-EFG0', 'ABCD-EFG1', 'ABCDEFGO', 'ABCDEFGI', 'ABCDEFGL', null, undefined, 12345678]) assert.equal(CC.codeNorm(bad), '', String(bad));
  assert.equal(CC.codeShow('nope'), '');
});

test('where an assistant may be sent back to: https anywhere, http on this computer only, an app\'s own scheme; never a script', () => {
  for (const ok of ['https://assistant.example/callback', 'https://a.b.example:8443/cb?x=1', 'http://127.0.0.1:53999/callback', 'http://localhost/cb', 'http://[::1]:9/cb', 'myassistant://callback', 'com.example.app:/oauth'])
    assert.equal(CC.redirectOk(ok), true, ok);
  for (const bad of ['http://assistant.example/cb', 'https://assistant.example/cb#frag', 'javascript:alert(1)', 'data:text/html,x', 'file:///etc/passwd', 'vbscript:x', 'blob:x', 'about:blank', 'https://localhost/cb',
    'https://a b.example/cb', 'https://assistant.example/cb"><x', 'https://assistant.example/\ncb', '', null, 42, 'ftp://x.example/a', 'x', 'https://' + 'a'.repeat(400) + '.example/'])
    assert.equal(CC.redirectOk(bad), false, String(bad));
  assert.equal(CC.hostOf('https://Assistant.Example/cb'), 'assistant.example'); assert.equal(CC.hostOf('http://127.0.0.1:5/cb'), 'localhost'); assert.equal(CC.hostOf('myassistant://cb'), 'myassistant:'); assert.equal(CC.hostOf('javascript:1'), '');
  assert.equal(CC.sameRedirect('http://127.0.0.1:1/cb', 'http://127.0.0.1:2/cb'), true, 'a local app may come back on any port');
  assert.equal(CC.sameRedirect('http://127.0.0.1:1/cb', 'http://127.0.0.1:2/other'), false); assert.equal(CC.sameRedirect('https://a.example:1/cb', 'https://a.example:2/cb'), false);
});

test('an assistant\'s program registers without anything being stored: its id is its name and its return addresses', () => {
  const made = CC.registerOf({ client_name: 'Küchen <b>Helfer</b>', redirect_uris: ['http://127.0.0.1:3000/cb', 'https://assistant.example/cb'] });
  assert.equal(made.token_endpoint_auth_method, 'none'); assert.deepEqual(made.response_types, ['code']); assert.ok(made.grant_types.includes('authorization_code') && made.grant_types.includes(CC.DEVICE));
  assert.match(made.client_id, /^lw1\.[A-Za-z0-9_-]+$/); assert.doesNotMatch(made.client_name, /[<>]/);
  assert.deepEqual(CC.clientOf(made.client_id), { name: 'Küchen b Helfer /b', uris: ['http://127.0.0.1:3000/cb', 'https://assistant.example/cb'] });
  for (const bad of [{}, { redirect_uris: [] }, { redirect_uris: ['javascript:alert(1)'] }, { redirect_uris: ['https://ok.example/cb', 'http://evil.example/cb'] }, { redirect_uris: 'https://ok.example/cb' },
    { redirect_uris: Array.from({ length: 9 }, (_, i) => 'https://a' + i + '.example/cb') }, null]) assert.equal(CC.registerOf(bad), null, JSON.stringify(bad));
  for (const bad of ['', 'lw1.', 'lw1.!!!', 'lw2.' + made.client_id.slice(4), 'lw1.' + Buffer.from('{"n":"x","r":["javascript:1"]}').toString('base64url'), 'lw1.' + Buffer.from('[]').toString('base64url'), 'lw1.' + 'A'.repeat(3000), null])
    assert.equal(CC.clientOf(bad), null, String(bad).slice(0, 30));
  /* the request the answering page hands on */
  const ch = 'c'.repeat(43), ok = CC.askOf({ client_id: made.client_id, redirect_uri: 'http://127.0.0.1:4444/cb', code_challenge: ch, code_challenge_method: 'S256', response_type: 'code' });
  assert.deepEqual(ok, { name: 'Küchen b Helfer /b', client_id: made.client_id, redirect_uri: 'http://127.0.0.1:4444/cb', challenge: ch, host: 'localhost' });
  assert.equal(CC.askOf({ client_id: made.client_id, redirect_uri: 'https://other.example/cb', code_challenge: ch, code_challenge_method: 'S256' }).error, 'invalid_redirect', 'only an address it registered');
  assert.equal(CC.askOf({ client_id: made.client_id, code_challenge: ch, code_challenge_method: 'S256' }).error, 'invalid_redirect', 'two addresses: it must say which');
  assert.equal(CC.askOf({ client_id: made.client_id, redirect_uri: 'https://assistant.example/cb', code_challenge: ch, code_challenge_method: 'plain' }).error, 'invalid_challenge', 'S256 only');
  assert.equal(CC.askOf({ client_id: made.client_id, redirect_uri: 'https://assistant.example/cb', code_challenge: 'short', code_challenge_method: 'S256' }).error, 'invalid_challenge');
  assert.equal(CC.askOf({ client_id: made.client_id, redirect_uri: 'https://assistant.example/cb', code_challenge: ch, code_challenge_method: 'S256', response_type: 'token' }).error, 'unsupported_response_type');
  assert.equal(CC.askOf({ client_id: 'nobody', redirect_uri: 'https://assistant.example/cb', code_challenge: ch, code_challenge_method: 'S256' }).error, 'invalid_client');
});

test('what the server says about itself: where to ask, S256 only, no client secret, and plain steps any assistant can follow', () => {
  const res = CC.resMeta(BASE), as = CC.asMeta(BASE), help = CC.helpDoc(BASE);
  assert.deepEqual(res.authorization_servers, [F]); assert.equal(res.resource, F);
  assert.equal(as.issuer, F); /* 29 Dec 2026, night (DECISIONS.md "Preview first, then your OK"): some assistants only register when all four addresses sit on the issuer's own host, so the sign-in address is the function's door too; it sends the browser on to CC.PAGE. Before: CC.PAGE itself. */ assert.equal(as.authorization_endpoint, F + '/authorize'); assert.equal(as.token_endpoint, F + '/token'); assert.equal(as.registration_endpoint, F + '/register'); assert.equal(as.device_authorization_endpoint, F + '/pair');
  assert.deepEqual(as.code_challenge_methods_supported, ['S256']); assert.deepEqual(as.token_endpoint_auth_methods_supported, ['none']); assert.deepEqual(as.response_types_supported, ['code']);
  assert.ok(as.grant_types_supported.includes(CC.DEVICE)); assert.ok(!as.grant_types_supported.includes('implicit') && !as.grant_types_supported.includes('password'));
  assert.equal(CC.WWW(BASE, false), 'Bearer resource_metadata="' + F + '/.well-known/oauth-protected-resource"'); assert.match(CC.WWW(BASE, true), /^Bearer error="invalid_token", resource_metadata=/);
  assert.equal(help.address, F); assert.equal(help.connect_without_a_browser.length, 5); assert.match(help.connect_without_a_browser[0], /\/pair/); assert.match(help.connect_without_a_browser[2], /\/token/);
  assert.match(help.what, /never spend their credits, post for them or change their account/);
  /* the sentence a person hands over: the short address and their code, nothing secret, in the app's three languages */
  for (const l of ['en', 'de', 'es']) { const say = CC.sayText(l, 'ABCDEFGH'); assert.ok(say.includes('https://lowispike.com/ai') && say.includes('ABCD-EFGH'), l); assert.doesNotMatch(say, /supabase|functions\/v1|Bearer|token/i, l); assert.ok(say.length < 140, l); }
  assert.equal(CC.sayText('de', 'ABCDEFGH'), 'Verbinde dich mit meinem LOWiSPIKE Studio. So geht es: https://lowispike.com/ai Mein Code ist ABCD-EFGH.');
  /* the short address is that help as a page, written by the sync script from the same words */
  const { page } = require('../scripts/sync-connect-core.cjs'); assert.equal(AI, page(), 'run node scripts/sync-connect-core.cjs'); assert.ok(AI.includes('/functions/v1/studio-mcp/pair') && AI.includes('/functions/v1/studio-mcp/token')); assert.match(AI, /<html lang="en">/); assert.match(AI, /noindex/);
});

/* ---------------- the function, against a stand-in database that does what the SQL file says ---------------- */
function database() {
  const db = { links: [], asks: [], members: new Set([LENA]), log: [], now: 0 };
  const live = a => a.expires > db.now, uuid = () => crypto.randomUUID(), row = a => ({ id: a.id, name: a.name, kind: a.kind, host: a.oauth ? a.oauth.host || '' : '', state: a.state });
  const rpc = {
    is_app_owner: () => false,
    studio_member_uid: ({ p }) => db.members.has(p),
    studio_connect_use: ({ p_hash }) => { const l = db.links.find(x => x.hash === p_hash && !x.off); if (!l || !db.members.has(l.uid)) return null; l.used = 'now'; return { uid: l.uid, owner: false, over: false }; },
    studio_connect_state: ({ p_uid }) => ({ on: db.links.some(l => l.uid === p_uid && !l.off), since: null, used: null, waiting: 0 }),
    studio_connect_links_list: ({ p_uid }) => db.links.filter(l => l.uid === p_uid && !l.off).map(l => ({ id: l.id, name: l.name, since: 's', used: l.used || null })),
    studio_connect_off_id: ({ p_uid, p_id }) => { const l = db.links.find(x => x.uid === p_uid && x.id === p_id && !x.off); if (l) l.off = true; return !!l; },
    studio_connect_ask_open: ({ p_uid, p_code_hash }) => { assert.match(p_code_hash, HEX); db.asks = db.asks.filter(a => !(a.uid === p_uid && a.state === 'open')); const a = { id: uuid(), kind: 'device', state: 'open', code: p_code_hash, uid: p_uid, name: '', expires: db.now + 600 }; db.asks.push(a); return { id: a.id }; },
    studio_connect_ask_new: ({ p_kind, p_code_hash, p_poll_hash, p_name, p_oauth, p_max }) => { assert.match(p_code_hash, HEX); assert.match(p_poll_hash, HEX);
      if (db.asks.filter(a => !a.uid && a.state === 'waiting' && live(a)).length >= p_max) return { error: 'busy' };
      const a = { id: uuid(), kind: p_kind, state: 'waiting', code: p_code_hash, poll: p_poll_hash, name: p_name, oauth: p_oauth, uid: null, expires: db.now + 600 }; db.asks.push(a); return { id: a.id }; },
    studio_connect_ask_join: ({ p_code_hash, p_poll_hash, p_name }) => { const a = db.asks.find(x => x.code === p_code_hash && x.state === 'open' && x.uid && live(x)); if (!a) return false; a.state = 'waiting'; a.poll = p_poll_hash; a.name = p_name; return true; },
    studio_connect_ask_claim: ({ p_uid, p_code_hash }) => { const a = db.asks.find(x => x.code === p_code_hash && x.state === 'waiting' && live(x) && (!x.uid || x.uid === p_uid)); if (!a) return null; a.uid = p_uid; return row(a); },
    studio_connect_ask_mine: ({ p_uid }) => db.asks.filter(a => a.uid === p_uid && live(a)).map(row),
    studio_connect_ask_answer: ({ p_uid, p_id, p_yes }) => { const a = db.asks.find(x => x.id === p_id && x.uid === p_uid && x.state === 'waiting' && live(x)); if (!a) return false; a.state = p_yes ? 'approved' : 'denied'; if (p_yes) a.expires = db.now + 600; return true; },
    studio_connect_ask_grant: ({ p_poll_hash, p_grant_hash }) => { const a = db.asks.find(x => x.poll === p_poll_hash && x.kind === 'oauth'); if (!a || !live(a)) return { state: 'gone' };
      if (a.state === 'approved' || a.state === 'granted') { a.state = 'granted'; a.grant = p_grant_hash; a.grantedAt = db.now; return { state: 'granted' }; } return { state: a.state }; },
    studio_connect_ask_take: ({ p_kind, p_hash, p_challenge, p_redirect, p_client, p_token_hash }) => { assert.match(p_token_hash, HEX); let a;
      if (p_kind === 'device') { a = db.asks.find(x => x.poll === p_hash && x.kind === 'device'); if (!a || !live(a)) return { state: 'gone' }; if (a.state === 'open' || a.state === 'waiting') return { state: 'pending' }; if (a.state === 'denied') return { state: 'denied' }; if (a.state !== 'approved') return { state: 'gone' }; }
      else { a = db.asks.find(x => x.grant === p_hash && x.kind === 'oauth'); if (!a || a.state !== 'granted' || a.grantedAt < db.now - 300) return { state: 'gone' };
        if (!a.oauth.challenge || a.oauth.challenge !== p_challenge || (p_redirect != null && a.oauth.redirect_uri !== p_redirect) || (p_client != null && a.oauth.client_id !== p_client)) { a.state = 'denied'; return { state: 'gone' }; } }
      if (!a.uid) return { state: 'gone' }; if (!db.members.has(a.uid)) return { state: 'members' };
      db.links.push({ id: uuid(), uid: a.uid, hash: p_token_hash, name: a.name }); a.state = 'done'; a.poll = null; a.grant = null; return { state: 'ok', name: a.name }; },
  };
  db.fetch = async (input, init) => {
    const u = new URL(typeof input === 'string' ? input : input.url), h = new Headers(init && init.headers), who = (h.get('authorization') || '').replace(/^Bearer /, ''), body = init && init.body ? String(init.body) : '';
    const J = (status, v) => new Response(JSON.stringify(v), { status, headers: { 'content-type': 'application/json' } });
    db.log.push({ path: u.pathname + u.search, body, who });
    if (u.pathname === '/auth/v1/user') return SESSIONS[who] ? J(200, { id: SESSIONS[who] }) : J(401, {});
    const p = u.pathname.replace('/rest/v1/', '');
    if (p.startsWith('rpc/')) { const f = rpc[p.slice(4)]; if (!f) return J(404, {}); if (p !== 'rpc/is_app_owner') assert.equal(who, SRK, 'the database is asked with the service role only'); return J(200, f(JSON.parse(body || '{}'))); }
    return J(200, []);
  };
  return db;
}
let HANDLER = null;
async function withDb(db, work) {
  if (!HANDLER) {
    globalThis.Deno = { env: { get: k => ({ SUPABASE_URL: BASE, SUPABASE_ANON_KEY: ANON, SUPABASE_SERVICE_ROLE_KEY: SRK })[k] }, serve: h => { HANDLER = h; } };
    await import(url.pathToFileURL(path.join(ROOT, 'supabase/functions/studio-mcp/index.ts')).href); await new Promise(r => setImmediate(r)); await new Promise(r => setImmediate(r));
  }
  const realFetch = globalThis.fetch, said = [], real = {};
  for (const k of ['log', 'info', 'warn', 'error', 'debug']) { real[k] = console[k]; console[k] = (...a) => { const line = a.join(' '); if (!/^\(node:\d+\) /.test(line)) said.push(line); }; }
  globalThis.fetch = db.fetch;
  const hit = (p, o) => HANDLER(new Request(F + (p || ''), Object.assign({ method: 'POST' }, o)));
  const open = async (p, body, form) => { const r = await hit(p, { headers: { 'content-type': form ? 'application/x-www-form-urlencoded' : 'application/json' }, body: form ? new URLSearchParams(body).toString() : JSON.stringify(body) }); return { status: r.status, j: await r.json().catch(() => null), r }; };
  const app = async (session, body) => { const r = await hit('', { headers: { 'content-type': 'application/json', origin: 'https://lowispike.com', authorization: 'Bearer ' + session }, body: JSON.stringify(body) }); return { status: r.status, j: await r.json().catch(() => null) }; };
  const mcp = (token, method) => hit('', { headers: { 'content-type': 'application/json', accept: 'application/json, text/event-stream', authorization: 'Bearer ' + token }, body: JSON.stringify({ jsonrpc: '2.0', id: 1, method }) });
  try { return await work({ hit, open, app, mcp, said }); } finally { globalThis.fetch = realFetch; for (const k of Object.keys(real)) console[k] = real[k]; }
}
const DEV = dc => ({ grant_type: CC.DEVICE, device_code: dc });
const secretsNeverStored = (db, secrets) => { for (const l of db.log) for (const s of secrets) assert.ok(!l.path.includes(s) && !l.body.includes(s), 'a secret reached the database in the clear: ' + l.path); };

test('the function: an assistant that is not connected learns where to ask; nothing here needs a secret', async () => {
  const db = database();
  await withDb(db, async (x) => {
    let r = await x.hit('', { headers: { 'content-type': 'application/json' }, body: '{"jsonrpc":"2.0","id":1,"method":"initialize"}' });
    assert.equal(r.status, 401); assert.equal(r.headers.get('www-authenticate'), CC.WWW(BASE, false)); assert.equal(r.headers.get('access-control-allow-origin'), '*'); assert.match(r.headers.get('access-control-expose-headers'), /WWW-Authenticate/);
    assert.equal((await r.json()).how_to_connect, F + '/connect');
    r = await x.hit('', { method: 'GET', headers: { accept: 'text/event-stream' } }); assert.equal(r.status, 401, 'a program opening a stream is told the same');
    r = await x.hit('', { method: 'GET' }); assert.equal(r.status, 200); assert.deepEqual(await r.json(), CC.helpDoc(BASE));
    r = await x.hit('/connect', { method: 'GET' }); assert.equal(r.status, 200); assert.deepEqual(await r.json(), CC.helpDoc(BASE));
    r = await x.hit('/.well-known/oauth-protected-resource', { method: 'GET' }); assert.deepEqual(await r.json(), CC.resMeta(BASE));
    for (const p of ['/.well-known/oauth-authorization-server', '/.well-known/openid-configuration']) { r = await x.hit(p, { method: 'GET' }); assert.equal(r.status, 200); assert.deepEqual(await r.json(), CC.asMeta(BASE)); }
    r = await x.hit('/jwks', { method: 'GET' }); assert.deepEqual(await r.json(), { keys: [] });
    r = await x.hit('/token', { method: 'OPTIONS' }); assert.equal(r.status, 204); r = await x.hit('/pair', { method: 'GET' }); assert.equal(r.status, 405); r = await x.hit('/connect', { body: '{}' }); assert.equal(r.status, 405);
    /* an unknown token sent as a header is told so (so the program asks again); a token of the wrong shape with a dot is a session and gets the page's answer */
    r = await x.mcp(CC.tokenFrom(crypto.randomBytes(32)), 'tools/list'); assert.equal(r.status, 401); assert.equal(r.headers.get('www-authenticate'), CC.WWW(BASE, true));
    r = await x.mcp('not.a.session', 'tools/list'); assert.equal(r.status, 401); assert.deepEqual(await r.json(), { error: 'sign_in' });
    assert.equal(db.asks.length, 0); assert.equal(db.links.length, 0); assert.deepEqual(x.said, []);
  });
});

test('the waiting way, started in the Studio: a code to hand over, the assistant asks, ONE Yes, and it is connected for good', async () => {
  const db = database();
  await withDb(db, async (x) => {
    const made = await x.app('session.lena.x', { action: 'ask_open' }); assert.equal(made.status, 200); assert.match(made.j.code, /^[A-Z2-9]{4}-[A-Z2-9]{4}$/); assert.equal(made.j.address, F); assert.equal(made.j.expires_in, 600);
    assert.equal(db.asks[0].code, sha(CC.codeNorm(made.j.code)), 'the code is kept as its hash'); assert.equal(db.asks[0].state, 'open');
    /* the assistant presents the code */
    const pair = await x.open('/pair', { name: 'Kitchen helper', code: made.j.code.toLowerCase() }); assert.equal(pair.status, 200); assert.match(pair.j.device_code, /^[A-Za-z0-9_-]{43}$/); assert.equal(pair.j.interval, 3); assert.ok(!('user_code' in pair.j), 'it already has the person\'s code');
    assert.equal(pair.r.headers.get('cache-control'), 'no-store');
    /* no key before the Yes, however often it asks */
    for (let i = 0; i < 3; i++) { const t = await x.open('/token', DEV(pair.j.device_code)); assert.equal(t.status, 400); assert.deepEqual(t.j, { error: 'authorization_pending' }); }
    assert.equal(db.links.length, 0);
    /* the Studio page sees the question, with the assistant's name */
    let mine = await x.app('session.lena.x', { action: 'ask_mine' }); assert.deepEqual(mine.j.asks.map(a => [a.name, a.state, a.kind]), [['Kitchen helper', 'waiting', 'device']]);
    const st = await x.app('session.lena.x', { action: 'link_state' }); assert.equal(st.j.asks.length, 1); assert.equal(st.j.address, F);
    /* somebody else cannot answer it */
    assert.equal((await x.app('session.ana.x', { action: 'ask_yes', id: mine.j.asks[0].id })).status, 403, 'no member');
    db.members.add(ANA); assert.deepEqual((await x.app('session.ana.x', { action: 'ask_yes', id: mine.j.asks[0].id })).j.ok, false, 'not theirs'); db.members.delete(ANA);
    assert.equal((await x.app('session.lena.x', { action: 'ask_yes', id: 'x' })).status, 400);
    /* Yes */
    const yes = await x.app('session.lena.x', { action: 'ask_yes', id: mine.j.asks[0].id }); assert.equal(yes.j.ok, true); assert.equal(yes.j.asks[0].state, 'approved');
    const tok = await x.open('/token', DEV(pair.j.device_code), true); assert.equal(tok.status, 200); assert.match(tok.j.access_token, /^[A-Za-z0-9_-]{43}$/); assert.equal(tok.j.token_type, 'Bearer'); assert.ok(!('expires_in' in tok.j), 'it does not expire');
    assert.equal(tok.r.headers.get('cache-control'), 'no-store');
    assert.equal(db.links.length, 1); assert.equal(db.links[0].hash, sha(tok.j.access_token)); assert.equal(db.links[0].uid, LENA); assert.equal(db.links[0].name, 'Kitchen helper');
    /* once: the same asking never yields a second key */
    assert.deepEqual((await x.open('/token', DEV(pair.j.device_code))).j, { error: 'expired_token' }); assert.equal(db.links.length, 1);
    /* the key works at the bare address as a header, and the code is worth nothing a second time */
    let r = await x.mcp(tok.j.access_token, 'tools/list'); assert.equal(r.status, 200); assert.equal((await r.json()).result.tools.length, 18);      /* 1 Jan 2027: and usage_report (17 before) */ /* 30 Dec 2026: and studio_work, studio_answer. Before: 15. */      /* night, later: and voices_offer. Before: 14. */      /* 29 Dec 2026, night (DECISIONS.md "Preview first, then your OK"): and job_next, job_status, job_progress. Before: 11. */
    assert.equal((await x.open('/pair', { name: 'Someone else', code: made.j.code })).status, 400);
    /* the page lists it by name; Switch off ends it at once */
    const list = (await x.app('session.lena.x', { action: 'link_state' })).j; assert.deepEqual(list.links.map(l => l.name), ['Kitchen helper']); assert.equal(list.on, true);
    assert.equal((await x.app('session.lena.x', { action: 'link_off', id: list.links[0].id })).j.ok, true);
    r = await x.mcp(tok.j.access_token, 'tools/list'); assert.equal(r.status, 401); assert.equal(r.headers.get('www-authenticate'), CC.WWW(BASE, true));
    secretsNeverStored(db, [tok.j.access_token, pair.j.device_code, CC.codeNorm(made.j.code)]); assert.deepEqual(x.said, []);
  });
});

test('the waiting way, started by the assistant: it shows a code and a link, the person types the code; No means no', async () => {
  const db = database();
  await withDb(db, async (x) => {
    const pair = await x.open('/pair', { client_name: 'Second helper' }); assert.equal(pair.status, 200); assert.match(pair.j.user_code, /^[A-Z2-9]{4}-[A-Z2-9]{4}$/);
    assert.equal(pair.j.verification_uri, CC.PAGE); assert.equal(pair.j.verification_uri_complete, CC.PAGE + '?code=' + pair.j.user_code); assert.equal(pair.j.expires_in, 600);
    assert.equal(db.asks[0].uid, null, 'nobody\'s until a person claims it');
    assert.equal((await x.app('session.lena.x', { action: 'ask_claim', code: 'ZZZZ-ZZZZ' })).status, 400); assert.equal((await x.app('session.lena.x', { action: 'ask_claim', code: '' })).status, 400);
    assert.equal((await x.app('session.ana.x', { action: 'ask_claim', code: pair.j.user_code })).status, 403, 'members only'); assert.equal(db.asks[0].uid, null);
    const claim = await x.app('session.lena.x', { action: 'ask_claim', code: pair.j.user_code.toLowerCase().replace('-', ' ') }); assert.equal(claim.status, 200); assert.equal(claim.j.ask.name, 'Second helper'); assert.equal(claim.j.ask.state, 'waiting');
    assert.deepEqual((await x.open('/token', DEV(pair.j.device_code))).j, { error: 'authorization_pending' });
    assert.equal((await x.app('session.lena.x', { action: 'ask_no', id: claim.j.ask.id })).j.ok, true);
    const t = await x.open('/token', DEV(pair.j.device_code)); assert.equal(t.status, 400); assert.equal(t.j.error, 'access_denied'); assert.equal(db.links.length, 0);
    assert.equal((await x.app('session.lena.x', { action: 'ask_yes', id: claim.j.ask.id })).j.ok, false, 'a No cannot be turned into a Yes');
    /* ten minutes: an ask nobody answered is gone */
    const late = await x.open('/pair', { name: 'Late helper' }); const c2 = await x.app('session.lena.x', { action: 'ask_claim', code: late.j.user_code }); db.now += 601;
    assert.equal((await x.app('session.lena.x', { action: 'ask_yes', id: c2.j.ask.id })).j.ok, false); assert.deepEqual((await x.open('/token', DEV(late.j.device_code))).j, { error: 'expired_token' });
    /* a membership that ended between the Yes and the pick-up: no key */
    const p3 = await x.open('/pair', { name: 'Third' }), c3 = await x.app('session.lena.x', { action: 'ask_claim', code: p3.j.user_code }); await x.app('session.lena.x', { action: 'ask_yes', id: c3.j.ask.id });
    db.members.delete(LENA); const t3 = await x.open('/token', DEV(p3.j.device_code)); assert.equal(t3.j.error, 'access_denied'); assert.equal(db.links.length, 0); db.members.add(LENA);
    /* malformed asks */
    assert.equal((await x.open('/token', { grant_type: 'password', username: 'x' })).j.error, 'unsupported_grant_type'); assert.equal((await x.open('/token', DEV('short'))).j.error, 'invalid_grant');
    assert.equal((await x.hit('/pair', { headers: { 'content-type': 'application/json' }, body: '{"name":"' + 'x'.repeat(9000) + '"}' })).status, 400, 'a large body is refused');
    assert.equal((await x.hit('/pair', { headers: { 'content-type': 'application/json' }, body: '[1]' })).status, 400);
    /* too many unanswered asks at one time: the door asks for patience instead of filling the table */
    db.asks = Array.from({ length: CC.ASK.waitingMax }, () => ({ id: 'x', uid: null, state: 'waiting', expires: db.now + 600 })); assert.equal((await x.open('/pair', { name: 'One more' })).status, 429);
    assert.deepEqual(x.said, []);
  });
});

test('the browser way: register, the person\'s Yes on our page, a one-time code bound to the assistant\'s own secret, one key', async () => {
  const db = database();
  await withDb(db, async (x) => {
    const CB = 'https://assistant.example/callback', verifier = CC.tokenFrom(crypto.randomBytes(48)), challenge = crypto.createHash('sha256').update(verifier).digest('base64url');
    const reg = await x.open('/register', { client_name: 'Browser helper', redirect_uris: [CB] }); assert.equal(reg.status, 201); assert.equal(reg.j.token_endpoint_auth_method, 'none'); assert.ok(!('client_secret' in reg.j));
    assert.equal((await x.open('/register', { client_name: 'Bad', redirect_uris: ['http://evil.example/cb'] })).status, 400);
    /* the answering page hands the request on; a request that could send the person somewhere unregistered is refused and nothing is kept */
    const req = { response_type: 'code', client_id: reg.j.client_id, redirect_uri: CB, code_challenge: challenge, code_challenge_method: 'S256', state: 'abc' };
    for (const bad of [Object.assign({}, req, { redirect_uri: 'https://evil.example/cb' }), Object.assign({}, req, { code_challenge_method: 'plain' }), Object.assign({}, req, { client_id: 'x' }), Object.assign({}, req, { code_challenge: '' })])
      assert.equal((await x.open('/ask', bad)).status, 400);
    assert.equal(db.asks.length, 0);
    const run = async () => { const ask = await x.open('/ask', req); assert.equal(ask.status, 200); assert.equal(ask.j.name, 'Browser helper'); assert.equal(ask.j.host, 'assistant.example'); assert.equal(ask.j.redirect_uri, CB); assert.match(ask.j.code, /^[A-Z2-9]{4}-[A-Z2-9]{4}$/); return ask.j; };
    /* nothing before the Yes */
    let ask = await run(); assert.deepEqual((await x.open('/wait', { poll: ask.poll })).j, { state: 'waiting' });
    const claim = await x.app('session.lena.x', { action: 'ask_claim', code: ask.code }); assert.deepEqual([claim.j.ask.kind, claim.j.ask.host, claim.j.ask.name], ['oauth', 'assistant.example', 'Browser helper']);
    assert.deepEqual((await x.open('/wait', { poll: ask.poll })).j, { state: 'waiting' });
    await x.app('session.lena.x', { action: 'ask_yes', id: claim.j.ask.id });
    const w = await x.open('/wait', { poll: ask.poll }); assert.equal(w.j.state, 'granted'); assert.match(w.j.code, /^[A-Za-z0-9_-]{43}$/); assert.equal(w.j.iss, F);
    /* the one-time code alone is worth nothing: a wrong verifier ends it */
    const wrong = await x.open('/token', { grant_type: 'authorization_code', code: w.j.code, code_verifier: CC.tokenFrom(crypto.randomBytes(48)), redirect_uri: CB, client_id: reg.j.client_id }, true);
    assert.equal(wrong.status, 400); assert.deepEqual(wrong.j, { error: 'invalid_grant' });
    assert.deepEqual((await x.open('/token', { grant_type: 'authorization_code', code: w.j.code, code_verifier: verifier, redirect_uri: CB, client_id: reg.j.client_id }, true)).j, { error: 'invalid_grant' }, 'and the right one comes too late');
    assert.equal(db.links.length, 0);
    /* once more, done right */
    ask = await run(); const c2 = await x.app('session.lena.x', { action: 'ask_claim', code: ask.code }); await x.app('session.lena.x', { action: 'ask_yes', id: c2.j.ask.id }); const w2 = await x.open('/wait', { poll: ask.poll });
    assert.equal((await x.open('/token', { grant_type: 'authorization_code', code: w2.j.code, code_verifier: verifier, redirect_uri: 'https://other.example/cb', client_id: reg.j.client_id }, true)).j.error, 'invalid_grant', 'another return address ends it too');
    ask = await run(); const c3 = await x.app('session.lena.x', { action: 'ask_claim', code: ask.code }); await x.app('session.lena.x', { action: 'ask_yes', id: c3.j.ask.id }); const w3 = await x.open('/wait', { poll: ask.poll });
    const tok = await x.open('/token', { grant_type: 'authorization_code', code: w3.j.code, code_verifier: verifier, redirect_uri: CB, client_id: reg.j.client_id }, true);
    assert.equal(tok.status, 200); assert.equal(tok.j.token_type, 'Bearer'); assert.equal(db.links.length, 1); assert.equal(db.links[0].hash, sha(tok.j.access_token)); assert.equal(db.links[0].name, 'Browser helper');
    assert.equal((await x.open('/token', { grant_type: 'authorization_code', code: w3.j.code, code_verifier: verifier, redirect_uri: CB, client_id: reg.j.client_id }, true)).j.error, 'invalid_grant', 'a code works once');
    assert.equal((await x.mcp(tok.j.access_token, 'tools/list')).status, 200);
    /* a No on the page is told to the assistant's page */
    ask = await run(); const c4 = await x.app('session.lena.x', { action: 'ask_claim', code: ask.code }); await x.app('session.lena.x', { action: 'ask_no', id: c4.j.ask.id }); assert.deepEqual((await x.open('/wait', { poll: ask.poll })).j, { state: 'denied' });
    assert.deepEqual((await x.open('/wait', { poll: CC.tokenFrom(crypto.randomBytes(32)) })).j, { state: 'gone' }); assert.equal((await x.open('/wait', { poll: 'x' })).status, 400);
    /* the waiting way's secret cannot be used on the browser way and the other way round */
    const dev = await x.open('/pair', { name: 'D' }); assert.deepEqual((await x.open('/wait', { poll: dev.j.device_code })).j, { state: 'gone' });
    secretsNeverStored(db, [tok.j.access_token, w3.j.code, ask.poll, verifier]); assert.deepEqual(x.said, []);
  });
});

/* ---------------- the SQL ---------------- */
test('the SQL: one table only the function reaches, secrets only as hashes, ten minutes, and a key only after a Yes', () => {
  assert.match(SQL, /create table if not exists public\.studio_connect_asks \(/); assert.match(SQL, /alter table public\.studio_connect_asks enable row level security;/); assert.doesNotMatch(SQL, /create policy/i);
  assert.match(SQL, /revoke all on public\.studio_connect_asks from public, anon, authenticated;/); assert.match(SQL, /uid uuid references auth\.users\(id\) on delete cascade/);
  for (const c of ['code_hash', 'poll_hash', 'grant_hash']) assert.match(SQL, new RegExp(c + " (is null or " + c + " )?~ '\\^\\[0-9a-f\\]\\{64\\}\\$'"), c + ' has the shape of a hash');
  assert.doesNotMatch(SQL.replace(/--.*$/gm, ''), /\b(token|code|poll|secret) text\b/, 'no column holds a secret in the clear');
  const fns = SQL.split(/\ncreate or replace function /).slice(1).map(s => ({ name: s.slice(0, s.indexOf('(')), head: s.slice(0, s.indexOf('$f$')), body: s.slice(s.indexOf('$f$')), all: s }));
  assert.deepEqual(fns.map(f => f.name.replace('public.', '')).sort(), ['studio_connect_ask_answer', 'studio_connect_ask_claim', 'studio_connect_ask_grant', 'studio_connect_ask_join', 'studio_connect_ask_mine', 'studio_connect_ask_new', 'studio_connect_ask_open', 'studio_connect_ask_take']);
  for (const f of fns) { assert.match(f.head, /security definer set search_path = ''/, f.name); assert.match(f.all, new RegExp('revoke all on function ' + f.name.replace('.', '\\.') + '\\([a-z, ]+\\) from public, anon, authenticated;'), f.name); assert.match(f.all, new RegExp('grant execute on function ' + f.name.replace('.', '\\.') + '\\([a-z, ]+\\) to service_role;'), f.name); }
  const take = fns.find(f => f.name.endsWith('ask_take')).body, answer = fns.find(f => f.name.endsWith('ask_answer')).body, claim = fns.find(f => f.name.endsWith('ask_claim')).body;
  assert.match(take, /if r\.state <> 'approved' then return/); assert.match(take, /r\.state <> 'granted' or r\.granted_at < now\(\) - interval '5 minutes'/); assert.match(take, /r\.oauth->>'challenge' is distinct from p_challenge/);
  assert.match(take, /if not public\.studio_member_uid\(r\.uid\) then return jsonb_build_object\('state','members'\)/); assert.match(take, /update public\.studio_connect_asks a set state = 'done', poll_hash = null, grant_hash = null/);
  assert.ok(take.indexOf('studio_member_uid') < take.indexOf('insert into public.studio_connect_links'), 'membership is checked before a key exists');
  assert.match(answer, /where a\.id = p_id and a\.uid = p_uid and a\.state = 'waiting' and a\.expires_at > now\(\)/, 'only one\'s own waiting ask can be answered');
  assert.match(claim, /\(a\.uid is null or a\.uid = p_uid\)/, 'an ask somebody claimed cannot be taken over');
  assert.equal((SQL.match(/interval '10 minutes'/g) || []).length >= 4, true); assert.doesNotMatch(SQL, /\t| +$/m); assert.ok(!SQL.endsWith('\n\n'));
});

/* ---------------- the page ---------------- */
test('the page: the question first, then who is connected, then one sentence to hand over; the link with the key is folded away', () => {
  const html = UI.slice(UI.indexOf('  function html() {'), UI.indexOf('  function jobsHTML() {'));
  const order = ['top()', 'ask +', 'listHTML()', 'ticketHTML()', 'jobsHTML()', 'canHTML()', "data-cx=\"old\""].map(s => { const i = html.lastIndexOf(s); assert.ok(i > 0, s); return i; });
  assert.deepEqual(order, order.slice().sort((a, b) => a - b), 'top to bottom');
  assert.match(UI, /btnId\('yes', t\('askYes'\), 'ld-btn--primary', a\.id/); assert.match(UI, /btnId\('no', t\('askNo'\), 'ld-btn--glass', a\.id/); assert.match(UI, /t\('askCare'\)/);
  assert.match(UI, /esc\(t\('askT', \{n: a\.name \|\| ''\}\)\)/, 'the assistant\'s name is shown as text, never as markup');
  assert.match(UI, /a\.host === 'localhost' \|\| \/:\$\/\.test\(a\.host\) \? t\('askLocal'\) : t\('askFrom', \{h: a\.host\}\)/, 'the browser way says where the request came from');
  /* one tap makes the sentence; it holds no secret; Copy; then the page waits for the assistant by itself */
  assert.match(UI, /call\(\{action: 'ask_open'\}\)/); assert.match(UI, /say: C\.sayText\(L, j\.code\)/); assert.match(UI, /S\.copy\(ST\.tk\.say\)/); assert.match(UI, /t\('step1'\)/); assert.match(UI, /t\('step2'\)/); assert.match(UI, /t\('waitAsk'\)/);
  /* the code an assistant showed: a box a thumb can use, any case, Enter works */
  assert.match(UI, /data-cx="codein" type="text" inputmode="text" autocapitalize="characters" autocomplete="off" autocorrect="off" spellcheck="false" maxlength="9"/); assert.match(UI, /if \(e\.key === 'Enter'\) \{ e\.preventDefault\(\); codeGo\(\); \}/);
  assert.match(CSS, /\.cx-in\{[^}]*min-height:50px/); assert.match(CSS, /\.cx-ask \.cx-acts \.ld-btn\{min-height:50px/); assert.match(CSS, /\.cx-page \.cx-off\{[^}]*min-height:40px/); assert.match(CSS, /\.cx-quiet\{[^}]*min-height:44px/);
  /* asking the server again and again happens only while something is open, with a timer that ends with the page */
  assert.match(UI, /function poll\(\) \{ clearTimeout\(pollT\); if \(need\(\)\) pollT = setTimeout\(tick, /); assert.match(UI, /onClose: function \(\) \{[^}]*clearTimeout\(pollT\); ST = null; \}/); assert.doesNotMatch(UI, /setInterval/);
  /* each assistant has its own Switch off, with a second tap */
  assert.match(UI, /data-cx="offid" data-id="' \+ esc\(l\.id\)/); assert.match(UI, /call\(\{action: 'link_off', id: id\}\)/);
  /* the person is only ever sent back to the address the server checked, and nothing of this is kept on the phone */
  assert.match(UI, /var oa = ST\.oa, u = oa\.redirect_uri; if \(!u \|\| !C\.redirectOk\(u\)\) \{ ST\.oa = \{bad: 'askBad'\}; return paint\(\); \}/); assert.equal((UI.match(/location\.assign\(/g) || []).length, 1);
  assert.doesNotMatch(UI, /localStorage|sessionStorage|indexedDB|document\.cookie/); assert.doesNotMatch(UI, /\b(alert|confirm|prompt)\s*\(/);
  /* signed out in that browser: the code to type where they are signed in, and the page goes on by itself */
  assert.match(UI, /t\('elsewhereT'\)/); assert.match(UI, /class="cx-bigcode"/); assert.match(UI, /openCall\('wait', \{poll: oa\.poll\}\)/);
  /* the open doors are called without the person's session */
  const oc = UI.slice(UI.indexOf('function openCall('), UI.indexOf('function takeAsks(')); assert.doesNotMatch(oc, /Authorization|apikey|getSession/);
  for (const a of ['ask_open', 'ask_claim', 'ask_mine', 'ask_yes', 'ask_no']) { assert.ok(UI.includes("'" + a + "'"), a); assert.ok(FN.includes('"' + a + '"'), a + ' on the server'); }
  assert.ok(FN.indexOf('"members_only"') < FN.indexOf('b.action === "ask_open"'), 'membership is checked before any of them');
});

test('the words: plain, in three languages, and what waits for the assistant says so honestly', () => {
  for (const k of ['leadYes', 'askT', 'askFrom', 'askLocal', 'askQ', 'askYes', 'askNo', 'askCare', 'yesDone', 'yesWait', 'yesBack', 'noDone', 'listT', 'since', 'stays', 'offOne', 'addT', 'addMore', 'adding', 'step1', 'sayCode', 'step2', 'waitAsk', 'codeOld', 'stopAdd',
    'haveCode', 'codeA', 'codeGo', 'codeNo', 'elsewhereT', 'elsewhere', 'elsewhere2', 'signHere', 'askBad', 'askGone', 'askBusy', 'oldWay', 'oldLead', 'oldBack', 'jobsWait', 'jobsNone', 'members']) {
    const a = CC.TX[k]; assert.ok(Array.isArray(a) && a.length === 3 && a.every(s => typeof s === 'string' && s.trim()), k);
    assert.doesNotMatch(a.join(' '), /\b(MCP|OAuth|token|API|endpoint|server|queue|billing|PKCE)\b/i, k + ': no tech words reach a person');
    if (k !== 'sayCode') assert.ok(UI.includes("'" + k + "'"), k + ' is on the page');
  }
  assert.equal(CC.t('askT', 'en', { n: 'Kitchen helper' }), '“Kitchen helper” wants to connect to your Studio.'); assert.equal(CC.t('askYes', 'de'), 'Ja, verbinden'); assert.equal(CC.t('askQ', 'es'), '¿Es tu asistente?');
  assert.equal(CC.t('leadYes', 'en'), 'Your own AI assistant can work in your Studio. You say yes once, and it stays connected.');
  assert.match(UI, /t\(ST\.links && ST\.links\.length \? 'jobsWait' : 'jobsNone'\)/, 'waiting work says who will do it, or that nobody will yet');
  assert.match(CC.t('jobsNone', 'en'), /nobody is making these yet/);
});

test('the two small pages: the address an assistant sends its person to, and the short address a person hands over', () => {
  assert.match(HOP, /location\.replace\('\.\.\/\?hub=1&cx=1' \+ \(location\.search\.length > 1 \? '&' \+ location\.search\.slice\(1\) : ''\)\);/, 'it hands the request on untouched');
  assert.match(HOP, /<meta name="robots" content="noindex">/); assert.match(HOP, /<meta name="referrer" content="no-referrer">/, 'the request is not passed to other sites'); assert.equal((HOP.match(/<script/g) || []).length, 1); assert.doesNotMatch(HOP, /src=|fetch\(|localStorage/);
  /* the Studio reads the request once and tidies the address, so a reload or the Back button cannot repeat it */
  assert.match(UI, /if \(q\.get\('cx'\) !== '1'\) return null;/); assert.match(UI, /W\.history\.replaceState\(null, '', W\.location\.pathname \+ \(q\.get\('hub'\) === '1' \? '\?hub=1' : ''\)\);/);
  assert.match(UI, /\['client_id', 'redirect_uri', 'code_challenge', 'code_challenge_method', 'response_type', 'state', 'code'\]/);
  const sw = R('sw.js'); assert.match(sw, /if \(req\.mode === "navigate" && !isShell\(url\)\) return;/, 'the app\'s offline shell does not swallow these pages');
  assert.match(AI, /<h1>LOWiSPIKE Studio, for AI assistants<\/h1>/); assert.match(AI, /Are you a person\?/); assert.doesNotMatch(AI, /<script/);
  for (const f of ['studio/connect/index.html', 'ai/index.html', 'supabase/tx/studio_connect_yes_20261229.sql', 'tests/studio-connect-yes-20261229.test.cjs']) { const t = R(f); assert.ok(t.endsWith('\n') && !t.endsWith('\n\n'), f); assert.doesNotMatch(t, /[ \t]+$/m, f); }
});

test('the way in: every row of the More AI page reacts to a tap (it was dead: the rows sat outside the menu the tap handler looks in)', () => {
  const HOME = R('studio/home.js'), tap = HOME.slice(HOME.indexOf('  function onTap(e) {'), HOME.indexOf('  function onTap(e) {') + 900);
  assert.match(tap, /inPics = b\.closest\('#pg-pics, #pg-talk, #pg-aimore, #pg-folder, #pg-aivids, #pg-mine, #pg-more'\); if \(!inMain && !inPics\) return;/);
  assert.match(HOME, /P\.push\('aimore', \{/); for (const k of ['remix', 'connect', 'pcred', 'pkey']) assert.match(HOME, new RegExp("if \\(k === '" + k + "'\\) return "), k + ' has its tap');
  assert.match(HOME, /if \(k === 'connect'\) return W\.StudioConnect && W\.StudioConnect\.open\(\);/);
  /* 29 Dec 2026, later (the Studio's two main rows): home.js?v=19. The talking video (remix) left the More AI page and is a main row
     (its tap is the same line, pinned above); More AI now holds credits, the assistant and the own key. Before: v=18, remix in More AI. */
  assert.match(R('studio/index.html'), /<script src="home\.js\?v=35"><\/script>/); /* 30 Dec 2026, afternoon (the tab SKL): home v27. (Monthly price, DECISIONS.md): home v26, member v9, paywall v3, st v6 */   /* 29 Dec 2026, evening (front page, tests/studio-front-20261229.test.cjs): v=20, the folder pages and the AI videos page. Before: v=19. */ /* 30 Dec 2026 (the box look behind the tabs): home v24, member v8. Before: 23, 7 */
  const more = HOME.slice(HOME.indexOf('  function aiMoreRows() {'), HOME.indexOf('  function aiMoreRows() {') + 700);
  assert.match(more, /var rows = connectRow\(''\);/); /* 30 Dec 2026: no credits row (nothing costs credits any more). Before: row('pcred', ...) */ assert.doesNotMatch(more.split('\n  }')[0], /row\('remix'/);
});

test('nobody is named: no assistant product and no company, in the new files either', () => {
  const NAMES = ['edualc', 'tpgtahc', 'inimeg', 'ianepo', 'ciporhtna', 'tolipoc', 'ytixelprep', 'korg', 'lartsim', 'keespeed', 'tfosorcim', 'elgoog', 'esum', 'aknit'].map(s => s.split('').reverse().join(''));
  const re = new RegExp('\\b(' + NAMES.join('|') + ')', 'i');
  /* 29 Dec 2026, later (the hand-off, studio/handoff.js; the owner wants the one assistant named on the buttons): exactly ONE name
     may stand in exactly ONE place, connect-core.js's HELPER line, and every word reaches it through {n}. Everything else stays
     nameless: every other name in connect-core.js, and every name in the other files. Before: no name anywhere.
     Late that night the line got the address the installed app takes over (/chat) and the app's own (app). Before: '…/', no app. */
  const CORE = 'studio/connect-core.js', one = NAMES[NAMES.length - 2], oneRe = new RegExp('\\b' + one, 'gi');
  for (const f of ['studio/connect/index.html', 'ai/index.html', 'supabase/tx/studio_connect_yes_20261229.sql', 'tests/studio-connect-yes-20261229.test.cjs', 'studio/connect.js', 'studio/connect-core.js', 'studio/connect.css', 'supabase/functions/studio-mcp/index.ts']) {
    const src = R(f), txt = f === CORE ? src.replace(/^  var HELPER = \{name: '[A-Z][a-z]+', open: 'https:\/\/[a-z.]+\/chat', app: '[a-z]+:\/\/chat', get: 'https:\/\/[a-z.]+\/join', code: '[A-Z0-9]{0,12}'\};$/m, '') : src;
    assert.equal((re.exec(txt) || [null])[0], null, f);
  }
  assert.equal(R(CORE).split('\n').filter(l => { oneRe.lastIndex = 0; return oneRe.test(l); }).length, 1, 'the name stands on one line of the whole file (its name and its own two public addresses)');
  const C2 = require('../studio/connect-core.js'); assert.equal(C2.HELPER.name.toLowerCase(), one);
  /* and no word of the table carries it: the tables say {n} */
  for (const k of Object.keys(C2.TX || {})) for (const w of [].concat(C2.TX[k])) assert.ok(!oneRe.test(String(w)) || (oneRe.lastIndex = 0, false), k);
  for (const k of ['hoAdd', 'hoT', 'hoDoneT']) for (const l of ['en', 'de', 'es']) { assert.match(C2.t(k, l, {n: C2.HELPER.name}), new RegExp(C2.HELPER.name)); assert.doesNotMatch(C2.t(k, l, {n: C2.HELPER.name}), /[{}]/); }
});

/* 29 Dec 2026, later: the page said "That did not work" for everybody with two connected assistants. The state function read
   ONE row for "since" and "used"; with two links the database stopped the whole call. The newest definition must not do that. */
test('the Connect page\'s state works with several assistants: since and used are a min and a max, never a one-row reading', () => {
  const fs = require('node:fs'), path = require('node:path'), dir = path.join(__dirname, '..', 'supabase', 'tx');
  const files = fs.readdirSync(dir).filter((f) => /\.sql$/.test(f) && /function public\.studio_connect_state\(/.test(fs.readFileSync(path.join(dir, f), 'utf8')));
  const newest = files.sort((a, b) => { const d = (n) => (n.match(/(\d{8})/) || [0, '0'])[1] + (/_many_/.test(n) ? 'z' : 'a'); return d(a) < d(b) ? -1 : 1; }).pop();
  const sql = fs.readFileSync(path.join(dir, newest), 'utf8'), body = sql.slice(sql.indexOf('function public.studio_connect_state('));
  assert.match(body, /'since', \(select min\(l\.created_at\)/);
  assert.match(body, /'used', \(select max\(l\.last_used\)/);
  assert.doesNotMatch(body.split('$f$;')[0], /select l\.(created_at|last_used) from/);
});
