/* The Studio's payment lock is the owner's own switch, and the price field shows the lowest sensible price (8 Dec 2026, Emmanuel:
   "Do I even have the power to just unlock it? Give me the power ... I want to be able to click on the button that locks it in the
   payment, or turn it off, and then it's open for everyone else"; "the minimum payment subscription ... in the text where I have to
   write the price ... like faded"). The two server functions run here for real (their TypeScript with the types stripped) against a
   pretend backend, so what they answer is measured, not read off the source. The SQL itself was run against a local Postgres
   (see TESTING.md); here its rules are pinned as text. */
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path'), vm = require('vm');
const R = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const strip = require('node:module').stripTypeScriptTypes, { ownAi } = require('./lib-own-ai.cjs');
const json = (b, s) => new Response(JSON.stringify(b), { status: s || 200, headers: { 'Content-Type': 'application/json' } });
const U = { owner: '00000000-0000-4000-8000-000000000001', paid: '00000000-0000-4000-8000-000000000002', grant: '00000000-0000-4000-8000-000000000003', plain: '00000000-0000-4000-8000-000000000004', guest: '00000000-0000-4000-8000-000000000005', fresh: '00000000-0000-4000-8000-000000000006' };
const soon = new Date(Date.now() + 20 * 86400e3).toISOString();
const PEOPLE = { owner: { id: U.owner, email: 'o@example.invalid', app_metadata: {} }, paid: { id: U.paid, email: 'p@example.invalid', app_metadata: { lowi_member_until: soon } },
  grant: { id: U.grant, email: 'g@example.invalid', app_metadata: { lowi_member_grant: true } }, plain: { id: U.plain, email: 'n@example.invalid', app_metadata: {} },
  guest: { id: U.guest, is_anonymous: true, app_metadata: {} }, fresh: { id: U.fresh, email: 'f@example.invalid', app_metadata: {} } };
const tokenOf = init => String((init.headers || {}).Authorization || (init.headers || {}).authorization || '').replace(/^Bearer\s+/, '');
/* load one edge function and hand back its request handler */
function edge(file, routes) {
  const env = { SUPABASE_URL: 'https://sb.test', SUPABASE_ANON_KEY: 'anon-key', SUPABASE_SERVICE_ROLE_KEY: 'service-key', STRIPE_SECRET_KEY: 'sk_test' };   /* 30 Dec 2026, evening (DECISIONS.md "instant things: the app's own AI again"): no key of the app's AI here, so every ask takes the assistant's road; the instant road is tests/instant-ai-20261230.test.cjs */
  let handler = null; const calls = [];
  const ctx = vm.createContext({ Deno: { env: { get: k => env[k] }, serve: f => { handler = f; } }, fetch: async (u, init) => { calls.push({ u: String(u), init: init || {} }); return routes(String(u), init || {}); },
    Response, Request, Headers, URLSearchParams, URL, TextEncoder, TextDecoder, AbortController, setTimeout, clearTimeout, atob, btoa, console: { error() { }, log() { }, warn() { } } });
  /* changed 9 Dec 2026: studio-ai imports its writer (./write.ts); edgeSource puts local imports in place */
  vm.runInContext(require('./lib-edge-source.cjs').edgeSource(file), ctx);
  const call = async (who, body) => { const r = await handler(new Request('https://fn.test/x', { method: 'POST', headers: Object.assign({ 'content-type': 'application/json' }, who ? { authorization: 'Bearer ' + who } : {}), body: JSON.stringify(body) })); return { status: r.status, body: await r.json() }; };
  return { call, calls };
}
/* the backend the member function talks to: accounts, the switch, Stripe */
function memberWorld(o) {
  const st = Object.assign({ open: false, subs: [], search: true, stripe: true, meta: {}, stripeCalls: [] }, o || {});
  const f = edge('supabase/functions/member/index.ts', (u, init) => {
    const tok = tokenOf(init);
    if (u.endsWith('/auth/v1/user')) return PEOPLE[tok] ? json(PEOPLE[tok]) : json({}, 401);
    if (u.endsWith('/rpc/is_app_owner')) return json(tok === 'owner');
    if (u.endsWith('/rpc/studio_open')) return json(st.open);
    if (u.endsWith('/rpc/studio_open_set')) { if (tok !== 'owner') return json({ message: 'owner only' }, 400); st.open = JSON.parse(init.body).p_open === true; return json(st.open); }
    if (u.includes('api.stripe.com')) {
      st.stripeCalls.push(u); if (!st.stripe) return json({ error: { message: 'down' } }, 500);
      if (u.includes('/products')) return json({ data: [{ id: 'prod_1', metadata: { lowi_kind: 'member' }, default_price: { id: 'price_1', unit_amount: 9900 } }] });
      if (u.includes('/subscriptions/search')) { if (!st.search) return json({ error: { message: 'search is not available' } }, 400);
        const uid = decodeURIComponent(u).match(/metadata\['uid'\]:'([^']+)'/)[1]; return json({ object: 'search_result', data: st.subs.filter(s => s.metadata.uid === uid && !s.justPaid).slice(0, 1), has_more: false }); }
      if (u.includes('/subscriptions?')) { const after = (u.match(/starting_after=([^&]+)/) || [])[1], i = after ? st.subs.findIndex(s => s.id === after) + 1 : 0; return json({ data: st.subs.slice(i, i + 100), has_more: i + 100 < st.subs.length }); }
      if (u.includes('/checkout/sessions')) return json({ url: 'https://checkout.stripe.test/pay' });
    }
    if (u.includes('/auth/v1/admin/users/')) { st.meta[u.split('/').pop()] = JSON.parse(init.body).app_metadata; return json({}); }
    return json({}, 404);
  });
  return Object.assign(f, { st });
}
const others = n => Array.from({ length: n }, (_, i) => ({ id: 'sub_' + i, metadata: { uid: 'someone-else-' + i }, current_period_end: Math.floor(Date.now() / 1000) + 86400 * 20 }));

test('only the owner flips the payment lock, and the switch does not need Stripe', async () => {
  const w = memberWorld({ stripe: false });
  for (const who of ['plain', 'paid', 'grant', 'guest']) { const r = await w.call(who, { action: 'lock', open: true }); assert.strictEqual(r.status, 403, who); assert.strictEqual(r.body.error, 'owner_only'); }
  assert.strictEqual((await w.call(null, { action: 'lock', open: true })).status, 401, 'signed out');
  assert.strictEqual(w.st.open, false, 'nobody else opened it');
  const on = await w.call('owner', { action: 'lock', open: true }); assert.deepStrictEqual(on, { status: 200, body: { ok: true, open: true } }); assert.strictEqual(w.st.open, true);
  const off = await w.call('owner', { action: 'lock', open: false }); assert.deepStrictEqual(off.body, { ok: true, open: false }); assert.strictEqual(w.st.open, false);
  assert.strictEqual((await w.call('owner', { action: 'lock', open: 'yes' })).body.open, false, 'only a real true opens it');
  assert.strictEqual(w.st.stripeCalls.length, 0, 'Stripe was never asked: the switch works while Stripe is down');
});
test('locked: only members and the owner are in. Open: everyone with a real account, never a guest session', async () => {
  const w = memberWorld();
  const st = async who => (await w.call(who, { action: 'status' })).body;
  assert.deepStrictEqual([(await st('owner')).member, (await st('paid')).member, (await st('grant')).member, (await st('plain')).member, (await st('guest')).member], [true, true, true, false, false]);
  assert.strictEqual((await st('plain')).open, false); assert.strictEqual((await st('plain')).cents, 9900, 'someone outside sees the price');
  assert.strictEqual((await st('guest')).anon, true, 'the page learns it is a guest: it asks to register, it never sells to a guest');
  await w.call('owner', { action: 'lock', open: true });
  const p = await st('plain'); assert.deepStrictEqual([p.member, p.open, p.anon], [true, true, false]);
  const g = await st('guest'); assert.deepStrictEqual([g.member, g.open, g.anon], [false, true, true], 'a guest session stays outside even when it is open');
  assert.strictEqual((await st('owner')).open, true); assert.strictEqual((await st('owner')).owner, true);
  assert.strictEqual((await w.call(null, { action: 'status' })).status, 401, 'signed out: sign in first (it is free)');
  await w.call('owner', { action: 'lock', open: false });
  assert.strictEqual((await st('plain')).member, false, 'locked again: outside again at once');
});
test('a guest session cannot buy: a paid membership always belongs to a real account', async () => {
  const w = memberWorld();
  const g = await w.call('guest', { action: 'checkout' }); assert.strictEqual(g.status, 401); assert.strictEqual(g.body.error, 'sign_in');
  const p = await w.call('plain', { action: 'checkout' }); assert.strictEqual(p.status, 200); assert.match(p.body.url, /^https:\/\/checkout\.stripe\.test\//);
  assert.strictEqual(w.st.stripeCalls.filter(u => u.includes('/checkout/sessions')).length, 1, 'only the real account reached the checkout');
});
test('a member is found however many subscribers there are (the old lookup only ever saw the first 100)', async () => {
  const mine = { id: 'sub_mine', metadata: { uid: U.fresh }, current_period_end: Math.floor(Date.now() / 1000) + 86400 * 10 };
  const subs = others(250).concat([mine], others(50).map(s => Object.assign({}, s, { id: s.id + 'b' })));
  let w = memberWorld({ subs });
  let r = (await w.call('fresh', { action: 'status' })).body;
  assert.strictEqual(r.member, true, 'subscriber number 251 is a member'); assert.strictEqual(r.refresh, true);
  assert.ok(Date.parse(w.st.meta[U.fresh].lowi_member_until) > Date.now() + 9 * 86400e3, 'and it is written to the account until the period ends');
  assert.strictEqual(w.st.stripeCalls.filter(u => u.includes('/subscriptions?')).length, 0, 'found by search, no paging');
  /* where Stripe offers no search: every page of the list */
  w = memberWorld({ subs, search: false });
  r = (await w.call('fresh', { action: 'status' })).body; assert.strictEqual(r.member, true, 'found by paging');
  assert.strictEqual(w.st.stripeCalls.filter(u => u.includes('/subscriptions?')).length, 3, 'three pages of 100');
  /* a payment made seconds ago is not in the search yet: the newest subscriptions are read too */
  w = memberWorld({ subs: [Object.assign({}, mine, { justPaid: true })].concat(others(40)) });
  assert.strictEqual((await w.call('fresh', { action: 'status' })).body.member, true, 'paid a moment ago: in');
  /* and someone who never paid stays outside without the function reading every page for nothing */
  w = memberWorld({ subs: others(450) });
  assert.strictEqual((await w.call('plain', { action: 'status' })).body.member, false);
  assert.strictEqual(w.st.stripeCalls.filter(u => u.includes('/subscriptions?')).length, 1, 'one page only when search works');
});
test('Stripe being down never keeps a member out, and members are let in without asking Stripe at all', async () => {
  let w = memberWorld({ stripe: false });
  for (const who of ['paid', 'grant', 'owner']) { const r = await w.call(who, { action: 'status' }); assert.strictEqual(r.status, 200, who); assert.strictEqual(r.body.member, true, who); }
  assert.strictEqual((await w.call('plain', { action: 'status' })).status, 502, 'someone outside cannot be checked without Stripe');
  await w.call('owner', { action: 'lock', open: true });
  assert.strictEqual((await w.call('plain', { action: 'status' })).body.member, true, 'open: a real account is in, Stripe or not');
  w = memberWorld();
  await w.call('paid', { action: 'status' }); await w.call('grant', { action: 'status' });
  assert.strictEqual(w.st.stripeCalls.length, 0, 'a member opening the Studio costs no Stripe request');
});

/* ---------- the Studio AI asks about membership itself ---------- */
function aiWorld(o) {
  const st = Object.assign({ members: [U.paid, U.grant], byId: true, takes: [], gemini: 0 }, o || {});
  /* 30 Dec 2026 (DECISIONS.md "the Creator Studio has no AI of its own"): the person's own assistant answers (tests/lib-own-ai.cjs). Before: Gemini, counted with ai_take. Any request to Google still counts in st.gemini, and must stay 0. */
  const own = ownAi(() => ({ texts: ['I swapped my morning toast for eggs and spinach and my energy stayed steady until lunch today.'] }), { on: !(o && o.alone) });
  const f = edge('supabase/functions/studio-ai/index.ts', async (u, init) => {
    const tok = tokenOf(init), mine = await own.route(u, init); if (mine) return mine;
    if (u.endsWith('/auth/v1/user')) return PEOPLE[tok] ? json(PEOPLE[tok]) : json({}, 401);
    if (u.endsWith('/rpc/is_app_owner')) return json(tok === 'owner');
    if (u.endsWith('/rpc/studio_member_uid')) { if (!st.byId) return json({ message: 'not found' }, 404); assert.strictEqual(tok, 'service-key', 'asked with the service role, never with the person\'s token'); return json(st.members.includes(JSON.parse(init.body).p)); }
    if (u.endsWith('/rpc/is_studio_member')) return json(!!PEOPLE[tok] && st.members.includes(PEOPLE[tok].id));
    if (u.endsWith('/rpc/ai_take')) { st.takes.push(JSON.parse(init.body)); return json('ok'); }
    if (u.includes('generativelanguage.googleapis.com')) { st.gemini++; return json({}, 500); }      /* 9 Dec 2026: the writer rejects a three-word fragment for an 8 s clip, so the recorded answer above is a real sentence */
    return json({}, 404);
  });
  const plain = f.call; return Object.assign(f, { st, own, call: (who, body) => plain(who, Object.assign(own.name(), body)) });
}
const CAP = { action: 'captions', clips: [{ sec: 8, style: 'I' }], bio: 'I cook simple food.', lang: 'en' };
test('Studio AI: not a member gets "members_only" (the member sheet), not "limit reached", and nothing is counted or sent to Google', async () => {
  const w = aiWorld();
  const r = await w.call('plain', CAP);
  assert.strictEqual(r.status, 403); assert.strictEqual(r.body.error, 'members_only');
  assert.strictEqual(w.st.takes.length, 0, 'no unit taken'); assert.strictEqual(w.st.gemini, 0, 'no AI request made'); assert.strictEqual(w.own.asks.length, 0, 'and nothing is written down for an assistant');
  const out = await w.call(null, CAP); assert.strictEqual(out.status, 401); assert.strictEqual(out.body.error, 'sign_in');
  for (const a of ['captions', 'spoken', 'transcribe', 'edit', 'words']) { const x = await w.call('plain', Object.assign({}, CAP, { action: a })); assert.strictEqual(x.body.error, 'members_only', a); }
  assert.strictEqual(w.st.gemini, 0);
});
test('Studio AI: a member is answered by their OWN assistant, the owner by theirs; nothing is taken from the app\'s AI; opening the lock lets a real account in', async () => {
  const w = aiWorld();
  const r = await w.call('paid', CAP); assert.strictEqual(r.status, 200, JSON.stringify(r.body));
  /* 30 Dec 2026 (DECISIONS.md "the Creator Studio has no AI of its own"): the ask is written down under the person's own id and the app's counters are not touched. Before: ai_take with 20 a day, the owner without an end. */
  assert.deepStrictEqual([w.own.asks[0].uid, w.own.asks[0].kind], [U.paid, 'write']); assert.strictEqual(w.st.takes.length, 0);
  await w.call('owner', CAP); assert.strictEqual(w.own.asks[1].uid, U.owner); assert.strictEqual(w.st.takes.length, 0); assert.strictEqual(w.st.gemini, 0, 'not one request to Google, for a member or for the owner');
  /* nobody connected: the page opens the connect screen, no other AI steps in */
  const alone = aiWorld({ alone: true }), z = await alone.call('paid', CAP); assert.strictEqual(z.status, 428); assert.deepStrictEqual(z.body, { error: 'connect_first' }); assert.strictEqual(alone.st.gemini, 0);
  /* the owner switched the payment lock off: the database now answers true for every real account (studio_member_uid) */
  w.st.members.push(U.plain);
  assert.strictEqual((await w.call('plain', CAP)).status, 200);
  /* a database that does not answer by id yet: the person's own session decides */
  const old = aiWorld({ byId: false });
  assert.strictEqual((await old.call('paid', CAP)).status, 200); assert.strictEqual((await old.call('plain', CAP)).body.error, 'members_only');
});
test('the database: the switch, who may flip it, and the limiter that only counts again', () => {
  const q = R('supabase/tx/studio_lock_20261208.sql'), flat = q.replace(/\s+/g, ' ');
  assert.match(flat, /create table if not exists public\.studio_settings \( id text primary key, open boolean not null default false/);
  assert.match(flat, /alter table public\.studio_settings enable row level security; revoke all on public\.studio_settings from public, anon, authenticated;/);
  assert.match(flat, /insert into public\.studio_settings \(id, open\) values \('main', false\) on conflict \(id\) do nothing;/, 'deploying changes nothing: it starts locked');
  assert.match(flat, /function public\.studio_open_set\(p_open boolean\)[^$]*\$f\$ begin if not public\.is_app_owner\(\) then raise exception 'owner only'; end if;/);
  assert.match(flat, /revoke all on function public\.studio_open_set\(boolean\) from public, anon;/);
  assert.match(flat, /or \(public\.studio_open\(\) and \(select auth\.uid\(\)\) is not null and not coalesce\(\(auth\.jwt\(\)->>'is_anonymous'\)::boolean, false\)\)/, 'open: a real account, never a guest session');
  assert.match(flat, /or \(public\.studio_open\(\) and not coalesce\(u\.is_anonymous, false\)\)/, 'the same by id');
  const take = q.slice(q.indexOf('create or replace function public.ai_take'));
  assert.ok(!/members_only|studio_member_uid/.test(take), 'ai_take no longer refuses by membership: the app\'s own AI (lowi-ai counts by the person\'s id) works for everyone again');
  assert.match(take, /total >= p_global_max::bigint \+ 60 \* public\.studio_paid_count\(\)/, 'the whole-app stop grows with paying members');
  assert.match(q, /exception when others then return 0;/, 'counting who pays can never break the limiter');
  /* the day's stop has three steps, so nobody can use the AI up for the people behind them (tools/sqltest/studio_lock.mjs runs it) */
  assert.match(take, /elsif total >= p_global_max::bigint \* 3 \/ 4 then[^\n]*\n\s+tier := public\.ai_tier\(p_subject\);\n\s+if tier = 0 then return 'global'; end if;/, 'guests and callers without a session stop at three quarters');
  assert.match(take, /if total >= p_global_max and \(tier < 2 or total >= p_global_max::bigint \+ 60 \* public\.studio_paid_count\(\)\) then return 'global'; end if;/, 'accounts stop at the full stop, people who pay or were let in go on');
  const tier = q.slice(q.indexOf('create or replace function public.ai_tier'), q.indexOf('create or replace function public.ai_take'));
  assert.match(tier, /if p_subject is null or p_subject !~\* '\^\[0-9a-f\]\{8\}-[^']*\(:\.\*\)\?\$' then return 0; end if;/, '"ip:..." and anything that is not a person\'s id is the lowest step, whatever the caller sends');
  assert.match(tier, /if not found then return 0; end if;\n\s+if let_in then return 2; end if;\n\s+return case when guest then 0 else 1 end;\nexception when others then return 1;/);
  assert.match(tier, /revoke all on function public\.ai_tier\(text\) from public, anon, authenticated;/);
  assert.match(R('tools/sqltest/studio_lock.mjs'), /at 300 guest sessions stop/);
  assert.match(take, /revoke execute on function public\.ai_take\(text, text, int, int\) from public, anon, authenticated;/);
  /* the rule that moved out of ai_take lives in each Studio function */
  assert.match(R('supabase/functions/studio-ai/index.ts'), /rpc\/studio_member_uid/); assert.match(R('supabase/functions/knowledge/index.ts'), /rpcAs\(auth, "is_studio_member"\)/);
  assert.match(R('supabase/functions/knowledge-voice/index.ts'), /rpcAs\(auth, "is_studio_member"\)/);
  assert.match(R('supabase/proposals/studio_tighten_20261203.sql'), /if not public\.studio_member_uid\(p_uid\) then return false; end if;/, 'pictures and videos: ai_credit_take keeps its own check');
  /* and the app's own AI really does count by the person's id, which is why the old rule hit it */
  assert.match(R('supabase/functions/lowi-ai/index.ts'), /const subject = uid \|\| "ip:"/);
});
test('the lowest sensible price: a member who uses their whole share every day is still paid for after Stripe and VAT', () => {
  const M = require('../studio/member.js'), f = M.floor();
  assert.deepStrictEqual(f, { ai: 6.3, min: 9, cents: 900 });
  const c = M.COST, left = f.min / (1 + c.VAT) - (f.min * c.STRIPE_PCT + c.STRIPE_FIX) - f.ai;
  assert.ok(left >= 0 && left < 1, 'at the minimum the owner is just above zero with the heaviest member: ' + left.toFixed(2));
  const under = (f.min - 1) / (1 + c.VAT) - ((f.min - 1) * c.STRIPE_PCT + c.STRIPE_FIX) - f.ai; assert.ok(under < 0, 'one euro less and that member costs money');
  assert.ok(M.floor(Object.assign({}, c, { DAY: 120 })).min > f.min && M.floor(Object.assign({}, c, { CALL_EUR: 0.001 })).min < f.min, 'it follows the costs');
  assert.strictEqual(c.DAY, 60, 'the same 60 requests a day a paying member adds to the daily stop in the database');
  assert.match(R('supabase/tx/studio_lock_20261208.sql'), /\+ 60 \* public\.studio_paid_count\(\)/);
});
test('the owner\'s panel: a real switch with its state in words, a question before opening for everyone, the faded minimum in the price field', () => {
  const m = R('studio/member.js'), css = R('studio/index.html');
  assert.match(m, /role="switch" aria-labelledby="mlkh" aria-describedby="mlks"/);
  assert.match(m, /sw\.setAttribute\('aria-checked', OPEN \? 'false' : 'true'\)/, 'on = locked');
  /* changed 30 Dec 2026 (the owner: "I should be able to set a monthly subscription ... make it easy for me so I can set it"): the page is
     "Monthly price", the price on top; charging is one tap once there is a price, free for everyone asks first, and a new price asks
     at once whether people should pay it from now on */
  assert.match(m, /sw\.onclick = function \(\) \{ if \(!HAS\) return; if \(!OPEN\) return question\(true\); if \(!CENTS\) \{ km\.textContent = t\('needPrice'\);[^\n]*lockSet\(false\); \};/, 'charging is one tap, free for everyone asks first');
  assert.match(m, /if \(OPEN && HAS\) question\(false\); \}\)/, 'a saved price asks whether to start');
  assert.ok(m.indexOf("id=\"mlpr\"") < m.indexOf("id=\"mlk\"") && m.indexOf("id=\"mlk\"") < m.indexOf("id=\"mlf\""), 'price, then the switch, then who gets in free');
  /* the pages can be live before the server knows the switch: the card then says "not ready yet" and the switch rests, never a
     button that fails. It wakes by itself the moment the server answers "open". */
  assert.match(m, /HAS = typeof j\.open === 'boolean';/);
  assert.match(m, /t\(OPEN \? 'lockOff' : 'lockOn'\) \+ \(HAS \? '' : ' ' \+ t\('lockWait'\)\); if \(!HAS\) sw\.disabled = true;/);
  assert.match(R('studio/ai-use.js'), /StudioMember\.server\(\) \? ' ' \+ esc\(t\('steps'\)\) : ''/, 'the AI page speaks of the three steps only when the server has them');
  assert.match(m, /D\.getElementById\('mlky'\)\.onclick = function \(\) \{ lockSet\(want\); \};/);
  assert.match(m, /call\(\{action: 'lock', open: open\}\)/);
  assert.match(m, /placeholder="' \+ F\.min \+ '"/); assert.match(m, /<i class="ml-min" aria-hidden="true">' \+ esc\(t\('minTag', String\(F\.min\)\)\)/);
  assert.match(m, /CENTS < F\.cents \? ' ' \+ t\('low', minP\) : ''/, 'a price under the minimum is saved, with a plain warning');
  assert.match(m, /if \(j\.anon && !MEM\) SIGNED = false;/, 'a guest is asked to sign in or register, never to pay');
  /* changed 10 Dec 2026 (owner message 13: one Studio screen, DECISIONS.md "10 Dec 2026: the Studio is one screen"): no pill button; the
     owner's Members row on the one screen says in words whether the lock is on or open, and repaints when it changes */
  const hm = R('studio/home.js');
/* changed 30 Dec 2026: the tile is "Monthly price", the first one under "Only you", and says the price and whether people pay it */
  assert.match(hm, /function priceRow\(\) \{ var M = W\.StudioMember; return M && M\.priceLine \? row\('members', 'price', M\.priceTitle\(\), M\.priceLine\(\)\) : ''; \}/);
  assert.strictEqual((hm.match(/priceRow\(\) \+ inviteRow\(\) \+ shopRow\(\) \+ row\('agent'/g) || []).length, 2, 'first, on both screens; the shop comes second since 31 Dec 2026');
  assert.match(m, /function priceLine\(\) \{ if \(!DONE\) return t\('checking'\); var p = CENTS \? money\(CENTS, CUR\) : ''; return p \? t\(OPEN \? 'pFree' : 'pOn', p\) : t\(OPEN \? 'pUnset' : 'pNone'\); \}/);
  assert.match(m, /function pillText\(\) \{ if \(W\.StudioHome && W\.StudioHome\.repaint\) W\.StudioHome\.repaint\('lock'\); \}/);
  assert.doesNotMatch(hm, /rMembers/);
  /* someone without an account, while the lock is off: "it is open, a free account is all you need", never "for members" */
  assert.match(m, /if \(!SIGNED\) \{ h = t\('sTitle'\); body = t\(OPEN \? 'oBody' : 'sBody'\);/);
  assert.match(m, /if \(!SIGNED\) \{ h = t\(ai \? 'aTitle' : 'vTitle'\); body = t\(OPEN \? 'oBody' : ai \? 'aBody' : 'vBody'\);/);
  assert.match(m, /\/rest\/v1\/rpc\/studio_open'\)/, 'without a session the page reads the switch\'s public yes/no');
  assert.match(m, /if \(String\(e && e\.message\) === 'sign_in'\) \{ SIGNED = false; MEM = false; openAsk\(\); \}/);
  for (const k of ['lock', 'lockOn', 'lockOff', 'openQ', 'openYes', 'openNo', 'lockSaved', 'openSaved', 'minTag', 'minWhy', 'low', 'mLocked', 'mOpen', 'oBody', 'lockWait', 'members', 'startQ', 'startYes', 'startNo', 'needPrice', 'money', 'freeH', 'pUnset', 'pFree', 'pOn', 'pNone']) {
    const hit = m.match(new RegExp('(?:\\n    |, )' + k + ": \\[('(?:[^'\\\\]|\\\\.)*'), ('(?:[^'\\\\]|\\\\.)*'), ('(?:[^'\\\\]|\\\\.)*')\\]")); assert.ok(hit, k + ' in EN, DE and ES');
    assert.ok(new Set([hit[1], hit[2], hit[3]]).size === 3, k + ': three different texts');
  }
  /* changed 10 Dec 2026 (owner message 13: one Studio screen ...): the Studio's own rules moved from index.html into studio/st.css */
  const st = R('studio/st.css');
  assert.match(st, /\.ml-sw::after\{content:"";position:absolute;inset:-6px\}/, 'a 44 px touch target');
  assert.match(st, /\.ml-min\{position:absolute;right:14px;[^}]*opacity:\.6;[^}]*pointer-events:none/);
  assert.match(st, /@media \(prefers-reduced-motion:reduce\)\{\.ml-sw,\.ml-sw i\{transition:none\}\}/);
  /* changed 10 Dec 2026: member.js v4 (the sign-in sheet says "you come straight back here", door-return.js does it) */
  /* changed 10 Dec 2026 (owner message 13: one Studio screen ...): v=5, the gate and the members panel are full pages */
  /* changed 20 Dec 2026 (studio-pay: the paywall sheet and the price with its currency): v=6 */
  /* updated 29 Dec 2026 (DECISIONS.md "Food video: one tap, made on the phone"): v7, reading a meal photo is let through for everyone signed in. Before: v=6 */
  assert.match(css, /<script src="member\.js\?v=15"><\/script>/); /* 30 Dec 2026, the Studio's guided tour (tests/studio-tour-20261230.test.cjs): v10. 30 Dec 2026 (the box look behind the tabs): home v24, member v8. Before: 23, 7. 30 Dec 2026, Monthly price: v9 */
});
test('it is written down: the decision, the contract, how server changes go live', () => {
  assert.match(R('DECISIONS.md'), /## 10 Dec 2026: the Studio's payment lock is the owner's own switch/);
  assert.match(R('DATA_CONTRACTS.md'), /studio_settings/); assert.match(R('DATA_CONTRACTS.md'), /action:"lock"|action: "lock"|`lock`/);
  assert.match(R('RELEASE.md'), /tx-deploy/); assert.match(R('TESTING.md'), /studio-lock\.test\.cjs/);
  assert.match(R('SCREEN_MAP.md'), /Payment lock/);
  /* the server part needs the owner's go: the pages, the docs and the ticket say so until it is deployed */
  assert.match(R('TICKETS.md'), /## LS-STUDIO-LOCK-SERVER/); assert.match(R('SCREEN_MAP.md'), /not ready yet/);
  const lists = [R('supabase/tx-sql.txt').trim().split('\n').filter(Boolean), R('supabase/tx-functions.txt').trim().split('\n')];
  /* changed 9 Dec 2026 (server-deploy): the lock is deployed (tx-deploy 2986c4ca, TICKETS.md LS-STUDIO-LOCK-SERVER done); the lists on main
     now name the next deploy, so only the lock's files are checked here */
  for (const f of ['supabase/tx/studio_lock_pre_20261208.sql', 'supabase/tx/studio_lock_20261208.sql', 'supabase/tx/studio_lock_check_20261208.sql']) assert.ok(R(f).length > 100, f);

  for (const f of lists[0]) assert.ok(R(f).length > 100, f);
  const looks = (R('supabase/tx/studio_lock_pre_20261208.sql') + R('supabase/tx/studio_lock_check_20261208.sql')).replace(/--[^\n]*/g, '').replace(/'[^']*'/g, "''");
  assert.doesNotMatch(looks, /\b(insert|update|delete|create|alter|drop|grant|revoke|truncate|do)\b/i, 'the two looks only read');
  assert.strictEqual((looks.match(/;/g) || []).length, 2, 'one select each');
});
