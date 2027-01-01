/* The Studio can be looked at by everyone and used by members who pay, at the price the owner sets (20 Dec 2026, Emmanuel: "make it
   so creator studio can be viewed but only used by members who pay (let me set the price)"). Pins: the paywall's rules
   (studio/paywall.js core), that a background request never opens it, the tools it stands in front of, the owner's price with its
   currency through the member function (run for real against a pretend backend and a pretend Stripe), the SQL row, and the docs.
   Browser walks (Chromium, pretend server and Stripe): see TESTING.md. */
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path'), vm = require('vm');
const R = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const PW = require('../studio/paywall.js');
const json = (b, s) => new Response(JSON.stringify(b), { status: s || 200, headers: { 'Content-Type': 'application/json' } });

test('who sees what: members, the owner and an open Studio never meet the paywall; no account gets the door first', () => {
  const d = PW.decide;
  assert.strictEqual(d({ signed: true, member: true }), 'none');
  assert.strictEqual(d({ signed: true, member: false, owner: true }), 'none');
  assert.strictEqual(d({ signed: true, member: false, open: true }), 'none', 'the owner\'s payment lock is off: free for every account');
  assert.strictEqual(d({ signed: true, member: false }), 'pay');
  assert.strictEqual(d({ signed: false, member: false }), 'door');
  assert.strictEqual(d({ signed: false, member: false, open: true }), 'door', 'open still needs a (free) account');
  assert.strictEqual(d({ signed: true, member: null }), 'none', 'not known yet: the server checks every request itself');
  assert.strictEqual(d({}), 'door');
});
test('the price the owner set, in its own currency and the person\'s language', () => {
  assert.strictEqual(PW.price(1200, 'eur', 'en'), '€12');
  assert.match(PW.price(1200, 'eur', 'de'), /^12\s€$/);
  assert.strictEqual(PW.price(1450, 'usd', 'en'), 'US$14.50');
  assert.match(PW.price(900, 'gbp', 'es'), /^9\s(£|GBP)$/);
  assert.strictEqual(PW.price(0, 'eur', 'en'), '', 'no price known: no price line');
  assert.strictEqual(PW.price(1200, 'jpy', 'en'), '', 'only the four currencies');
  assert.deepStrictEqual(PW.CUR, ['eur', 'usd', 'gbp', 'chf']);
});
test('the wish kept on the phone lasts two hours and only for the door or the checkout', () => {
  const now = 1e12;
  assert.ok(PW.fresh({ step: 'pay', at: now - 60e3 }, now));
  assert.ok(PW.fresh({ step: 'door', at: now - 3600e3 }, now));
  assert.strictEqual(PW.fresh({ step: 'pay', at: now - 2 * 3600e3 - 1 }, now), null);
  assert.strictEqual(PW.fresh({ step: 'other', at: now }, now), null);
  assert.strictEqual(PW.fresh({ step: 'pay', at: now + 5000 }, now), null, 'a time in the future is not trusted');
  assert.strictEqual(PW.fresh(null, now), null);
});
test('the tools it stands in front of exist where the Studio draws them; looking (tabs, rows, tiles) is never a tool', () => {
  const src = R('studio/home.js') + R('studio/space.js') + R('studio/index.html') + R('studio/cam.js');
  for (const sel of PW.USE) {
    const m = sel.match(/^\[data-(\w+)="(\w+)"\]$/) || sel.match(/^#(\w+)$/); assert.ok(m, sel);
    const needle = m.length === 3 ? new RegExp('data-' + m[1] + '="' + m[2] + '"|k === \'' + m[2] + '\'') : new RegExp("'" + m[1] + "'|id=\"" + m[1] + '"');
    assert.match(src, needle, sel + ' is drawn by the Studio');
  }
  for (const look of ['tab', 'about', 'swipe', 'know', 'school', 'members', 'texts', 'recs']) assert.ok(!PW.USE.includes('[data-h="' + look + '"]'), look + ' only looks');
  assert.ok(PW.USE.includes('[data-h="camgo"]') && PW.USE.includes('[data-h="go"]') && PW.USE.includes('[data-h="dlTalk"]'), 'record, the gold Write, the knowledge chat');
  const pw = R('studio/paywall.js');
  assert.match(pw, /D\.addEventListener\('click', function \(e\) \{\n    LAST_TAP = now\(\);\n    if \(!tool\(e\.target\)\) return;\n    var d = decide\(state\(\)\); if \(d === 'none'\) return;\n    e\.preventDefault\(\); e\.stopImmediatePropagation\(\);/, 'before the tool\'s own handler, only when someone is outside');
});
test('nothing opens by itself: a refused background request is not a tap (the old wall on opening the Studio)', () => {
  const m = R('studio/member.js'), pw = R('studio/paywall.js');
  assert.match(m, /if \(MEM === false\) \{ if \(gateNow\(\)\) sheet\('ai'\); return Promise\.resolve\(denied\(SIGNED \? 403 : 401\)\); \}/);
  assert.match(m, /MEM = false; if \(gateNow\(\)\) sheet\('ai'\); \} \}/);
  assert.match(m, /function gateNow\(\) \{ if \(W\.StudioTour && W\.StudioTour\.isOn\(\)\) return false; return !W\.StudioPaywall \|\| W\.StudioPaywall\.tapped\(\); \}/); /* 30 Dec 2026, the Studio's guided tour (tests/studio-tour-20261230.test.cjs): never over the tour */
  /* a tap on the app's tab around the frame gives the frame the browser's "user activation" too: only taps inside the Studio count */
  assert.match(pw, /function tapped\(\) \{ return now\(\) - LAST_TAP < 8000; \}/);
  assert.doesNotMatch(pw, /userActivation/);
  assert.match(R('studio/creator-style.js'), /call\(\{action: 'style', text: ''\}\)/, 'the background check that used to open the wall is still there, and harmless now');
});
test('the sheet: teal glass, what you get, the owner\'s price, one Become a member, Not now; closed by Back in one step', () => {
  const pw = R('studio/paywall.js'), css = R('studio/paywall.css'), pages = R('studio/pages.js');
  assert.match(pw, /data-mg="buy"/, 'the existing Stripe checkout (member.js buy)');
  assert.match(pw, /pw-no" data-pw="x">/, 'Not now');
  assert.strictEqual((pw.match(/ld-btn--primary/g) || []).length, 1, 'one main button');
  assert.match(pw, /\['pen', 'g1'\], \['cam', 'g2'\], \['ask', 'g6'\], \['map', 'g3'\], \['ask', 'g4'\], \['cap', 'g5'\], \['ask', 'g7'\]/); /* 31 Dec 2026: the list goes on (School, own AI videos, Creator Community) and stands under the price and its buttons */ assert.ok(pw.indexOf('priceHTML(s, day)') > 0 && pw.indexOf('data-mg="buy"') < pw.indexOf('pw-gets'), 'the button is in view before the list');
  assert.match(pw, /m\.id = 'mlock'/); assert.match(pages, /#mlock:not\(\[hidden\]\)/); assert.match(pages, /if \(el\.id === 'mlock'\) \{ el\.hidden = true; return; \}/);
  assert.match(pw, /m\.removeAttribute\('data-ld-door'\)/, 'no door ground over the Studio');
  assert.match(css, /#mlock\.pw\{position:fixed;inset:0;z-index:60;display:flex;background:transparent;/, 'the Studio stays in view behind the veil');
  assert.match(css, /--ld-accent:#5eead4;/, 'the app\'s teal everywhere, also on studio/ on its own');
  assert.match(css, /@media \(prefers-reduced-motion:reduce\)\{\.pw-card\{animation:none\}\}/);
  assert.match(css, /@media \(max-height:640px\)/, 'short phones keep both buttons in view');
  assert.match(css, /\.pw-gets li\{display:flex;align-items:center;gap:12px;min-height:44px;/);
  for (const k of ['title', 'subAi', 'subView', 'gets', 'g1', 'g2', 'g3', 'g4', 'month', 'welcome', 'preview']) {
    const a = PW.TX[k]; assert.strictEqual(a.length, 3, k); assert.strictEqual(new Set(a).size, 3, k + ': EN, DE, ES differ'); assert.ok(a.every(s => s.length <= 80), k + ': short');
  }
  assert.doesNotMatch(JSON.stringify(PW.TX), /cancel any ?time|guarantee|lose weight|cure/i, 'no promise the app cannot keep');
});
test('no account: the app\'s one sign-up sheet first, then the paywall; the wish brings them back', () => {
  const pw = R('studio/paywall.js'), m = R('studio/member.js');
  assert.match(pw, /P\.LowiOneDoor\.open\(\{why: 'studio'\}\)/);
  assert.match(R('one-door.js'), /studio: \['Open the Studio', 'Das Studio öffnen', 'Abrir el Studio'\]/);
  assert.match(pw, /if \(d === 'pay' && w\.step === 'door'\) \{ drop\(\); open\(w\.k, false\); return; \}/, 'just made an account: the paywall follows');
  assert.match(m, /W\.addEventListener\('storage', function \(e\) \{ if \(e\.key !== 'lowi\.auth'\) return;/, 'a sign-in in the page around the frame is seen here');
  assert.match(m, /if \(s && !SIGNED\) \{ SIGNED = true; MEM = null; DONE = false; check\(\); \}/);
});
test('paying: Stripe opens outside the frame, and they continue where they were', () => {
  const pw = R('studio/paywall.js'), m = R('studio/member.js');
  assert.match(m, /if \(W\.StudioPaywall\) W\.StudioPaywall\.leaving\(\); try \{ \(W\.top && W\.top !== W \? W\.top : W\)\.location\.href = j\.url; \}/);
  assert.match(m, /if \(!j \|\| !\/\^https:\\\/\\\/\/\.test\(j\.url \|\| ''\)\) throw new Error\('http'\);/, 'only an https checkout address');
  assert.match(pw, /if \(w\.step === 'pay' && w\.hub && !HUB && W\.top === W\) \{ try \{ localStorage\.setItem\(REOPEN, String\(now\(\)\)\); \} catch \(e\) \{ \} W\.location\.replace\('\.\.\/'\); return; \}/, 'started in the app\'s tab: back to the app');
  assert.match(pw, /toast\(tx\('welcome', L\)\)/);
  assert.match(pw, /if \(d === 'pay' && back && tries < 3\)/, 'Stripe tells about a new payment a moment late: ask again');
  assert.match(m, /redraw\(\); settle\(\); \}\)/);
  /* the server's way back stays fixed: the person cannot send the checkout anywhere else */
  assert.match(R('supabase/functions/member/index.ts'), /const back = "https:\/\/lowispike\.com\/studio\/";/);
});
test('members, the owner and an open Studio: the old gates stay as a second line, and they all go through the one sheet', () => {
  const m = R('studio/member.js');
  assert.match(m, /function sheet\(kind\) \{ SK = kind === 'ai' \? 'ai' : 'view'; MSG = ''; if \(W\.StudioPaywall\) return W\.StudioPaywall\.show\(SK, \{force: true\}\);/);
  for (const f of ['studio/home.js', 'studio/cam.js', 'studio/creator-style.js']) assert.match(R(f), /function gateOk\(\) \{ if \(W\.StudioMember && W\.StudioMember\.ok && W\.StudioMember\.ok\(\) === false\)/, f);
  assert.match(m, /state: function \(\) \{ return \{signed: SIGNED, member: MEM === true \? true : MEM === false \? false : null, owner: OWN, open: OPEN,/);
  const h = R('studio/index.html'); /* updated 29 Dec 2026 (DECISIONS.md "Food video: one tap, made on the phone"): v2, the food video is no longer a members' tool. Before: v=1 */ assert.ok(h.indexOf('<script src="paywall.js?v=10"></script>') > 0 && h.indexOf('<script src="paywall.js?v=10"></script>') < h.indexOf('<script src="member.js?v=15"></script>') /* member.js v7 the same day: a meal photo is read for everyone signed in. Before: v=6 */, 'paywall.js before member.js'); /* 30 Dec 2026 (the box look behind the tabs): home v24, member v8. Before: 23, 7 */
  assert.match(h, /<link rel="stylesheet" href="paywall\.css\?v=5">/);
});
test('the owner\'s price: one field and the currency in Members, a look at the paywall, euros for an older server', () => {
  const m = R('studio/member.js');
  assert.match(m, /<select id="mlcur" class="ml-cur" aria-label="' \+ esc\(t\('curL'\)\) \+ '">' \+ CURS\.map/);
  assert.match(m, /call\(\{action: 'price', euros: c \/ 100, amount: c \/ 100, currency: cur\}\)/);
  /* 1 Jan 2027: every server answers with the currency now, so the note for an older one left; a price the server did not keep is an error */
  assert.match(m, /CUR = String\(j\.currency \|\| 'eur'\)\.toLowerCase\(\);/); assert.match(m, /if \(!j \|\| j\.saved === false \|\| j\.cents !== c\) throw new Error\('price'\);/);
  assert.match(m, /W\.StudioPaywall\.show\('ai', \{preview: true\}\)/);
  for (const k of ['priceC', 'curL', 'pvBtn']) {
    const hit = m.match(new RegExp('(?:\\n    |, )' + k + ": \\[('(?:[^'\\\\]|\\\\.)*'), ('(?:[^'\\\\]|\\\\.)*'), ('(?:[^'\\\\]|\\\\.)*')\\]")); assert.ok(hit, k);
    assert.strictEqual(new Set([hit[1], hit[2], hit[3]]).size, 3, k);
  }
  assert.match(R('studio/paywall.css'), /\.ml-pr \.ml-cur\{flex:none;min-height:44px;/);
});

/* ---------- the member function, run for real ---------- */
const U = { owner: '00000000-0000-4000-8000-000000000001', plain: '00000000-0000-4000-8000-000000000004', paid: '00000000-0000-4000-8000-000000000002' };
const PEOPLE = { owner: { id: U.owner, email: 'o@example.invalid', app_metadata: {} }, plain: { id: U.plain, email: 'n@example.invalid', app_metadata: {} },
  paid: { id: U.paid, email: 'p@example.invalid', app_metadata: { lowi_member_until: new Date(Date.now() + 9e8).toISOString() } } };
function world(o) {
  const st = Object.assign({ row: null, sql: true, def: { id: 'price_default1', unit_amount: 9900, currency: 'eur' }, made: [], setCalls: [], checkout: null }, o || {});
  const env = { SUPABASE_URL: 'https://sb.test', SUPABASE_ANON_KEY: 'anon-key', SUPABASE_SERVICE_ROLE_KEY: 'service-key', STRIPE_SECRET_KEY: 'sk_test' };
  let handler = null;
  const tok = init => String((init.headers || {}).Authorization || (init.headers || {}).authorization || '').replace(/^Bearer\s+/, '');
  const routes = (u, init) => {
    const t = tok(init);
    if (u.endsWith('/auth/v1/user')) return PEOPLE[t] ? json(PEOPLE[t]) : json({}, 401);
    if (u.endsWith('/rpc/is_app_owner')) return json(t === 'owner');
    if (u.endsWith('/rpc/studio_open')) return json(false);
    if (u.includes('/rest/v1/studio_settings?')) { assert.strictEqual(t, 'service-key', 'the row is read with the service role'); if (!st.sql) return json({ message: 'column does not exist' }, 400); return json(st.row ? [st.row] : [{ price_cents: null, currency: 'eur', stripe_price: null }]); }
    if (u.endsWith('/rpc/studio_price_set')) { if (!st.sql) return json({ message: 'not found' }, 404); if (t !== 'owner') return json({ message: 'owner only' }, 400); const a = JSON.parse(init.body); st.setCalls.push(a);
      st.row = { price_cents: a.p_cents, currency: a.p_currency, stripe_price: a.p_stripe_price }; return json({ cents: a.p_cents, currency: a.p_currency, open: false }); }
    if (u.includes('api.stripe.com')) {
      const form = init.body ? Object.fromEntries(new URLSearchParams(String(init.body))) : null;
      if (u.includes('/v1/products?')) return json({ data: [{ id: 'prod_1', metadata: { lowi_kind: 'member' }, default_price: st.def }] });
      if (u.endsWith('/v1/prices')) { const id = 'price_new' + (st.made.length + 1) + 'abc'; st.made.push(Object.assign({ id }, form)); return json({ id }); }
      if (u.includes('/v1/products/prod_1')) { const p = st.made.find(x => x.id === form.default_price); st.def = { id: p.id, unit_amount: +p.unit_amount, currency: p.currency }; return json({ id: 'prod_1' }); }
      if (u.includes('/subscriptions')) return json({ data: st.subs || [], has_more: false }); /* 31 Dec 2026: checkout asks whether something is running already (search, then the list). Before: only /search */
      if (u.includes('/checkout/sessions')) { st.checkout = form; return json({ url: 'https://checkout.stripe.test/pay' }); }
    }
    return json({}, 404);
  };
  const ctx = vm.createContext({ Deno: { env: { get: k => env[k] }, serve: f => { handler = f; } }, fetch: async (u, init) => routes(String(u), init || {}),
    Response, Request, Headers, URLSearchParams, URL, TextEncoder, TextDecoder, AbortController, setTimeout, clearTimeout, atob, btoa, console: { error() { }, log() { }, warn() { } } });
  vm.runInContext(require('./lib-edge-source.cjs').edgeSource('supabase/functions/member/index.ts'), ctx);
  const call = async (who, body) => { const r = await handler(new Request('https://fn.test/x', { method: 'POST', headers: Object.assign({ 'content-type': 'application/json' }, who ? { authorization: 'Bearer ' + who } : {}), body: JSON.stringify(body) })); return { status: r.status, body: await r.json() }; };
  return { call, st };
}
test('member function: the owner sets 14.50 USD; Stripe gets exactly that monthly price; the row keeps it; the paywall reads it', async () => {
  const w = world();
  const r = await w.call('owner', { action: 'price', amount: 14.5, currency: 'USD' });
  assert.deepStrictEqual(r, { status: 200, body: { ok: true, cents: 1450, currency: 'usd', saved: true } });
  assert.deepStrictEqual([w.st.made[0].currency, w.st.made[0].unit_amount, w.st.made[0]['recurring[interval]'], w.st.made[0].product], ['usd', '1450', 'month', 'prod_1']);
  assert.deepStrictEqual(w.st.setCalls[0], { p_cents: 1450, p_currency: 'usd', p_stripe_price: 'price_new1abc' }, 'saved with the owner\'s own session (the database checks the owner)');
  const s = (await w.call('plain', { action: 'status' })).body;
  assert.deepStrictEqual([s.member, s.cents, s.currency], [false, 1450, 'usd'], 'a non-member is shown the owner\'s price');
  await w.call('plain', { action: 'checkout' });
  assert.strictEqual(w.st.checkout['line_items[0][price]'], 'price_new1abc', 'and charged exactly that price');
  assert.strictEqual(w.st.checkout.mode, 'subscription');
});
test('member function: only the owner, only real amounts, only the four currencies; older pages that send "euros" still work', async () => {
  const w = world();
  assert.strictEqual((await w.call('plain', { action: 'price', amount: 12, currency: 'eur' })).status, 403);
  assert.strictEqual((await w.call('paid', { action: 'price', amount: 12, currency: 'eur' })).status, 403);
  assert.strictEqual((await w.call(null, { action: 'price', amount: 12 })).status, 401);
  assert.strictEqual((await w.call('owner', { action: 'price', amount: 0.5, currency: 'eur' })).body.error, 'bad_price');
  assert.strictEqual((await w.call('owner', { action: 'price', amount: 1001, currency: 'eur' })).body.error, 'bad_price');
  assert.strictEqual((await w.call('owner', { action: 'price', amount: 12, currency: 'jpy' })).body.error, 'bad_currency');
  assert.strictEqual(w.st.made.length, 0, 'nothing reached Stripe');
  const old = await w.call('owner', { action: 'price', euros: 11 });
  assert.deepStrictEqual(old.body, { ok: true, cents: 1100, currency: 'eur', saved: true });
});
test('member function before the SQL is live: the price still changes (Stripe\'s default), status and checkout use Stripe as before', async () => {
  const w = world({ sql: false });
  const r = await w.call('owner', { action: 'price', amount: 10, currency: 'gbp' });
  assert.deepStrictEqual(r.body, { ok: true, cents: 1000, currency: 'gbp', saved: false });
  const s = (await w.call('plain', { action: 'status' })).body; assert.deepStrictEqual([s.cents, s.currency], [1000, 'gbp']);
  await w.call('plain', { action: 'checkout' }); assert.strictEqual(w.st.checkout['line_items[0][price]'], 'price_new1abc');
  const fresh = world(); const s0 = (await fresh.call('plain', { action: 'status' })).body;
  assert.deepStrictEqual([s0.cents, s0.currency], [9900, 'eur'], 'no price set yet: Stripe\'s current price');
  await fresh.call('plain', { action: 'checkout' }); assert.strictEqual(fresh.st.checkout['line_items[0][price]'], 'price_default1');
});
test('member function: a member opening the Studio still costs no Stripe request, and the lock switch is untouched', async () => {
  const src = R('supabase/functions/member/index.ts');
  assert.match(src, /if \(a === "status" && !owner && \(known \|\| \(open && !anon\)\)\) return out\(req, 200, \{ member: true,/);
  assert.ok(src.indexOf('if (a === "lock")') < src.indexOf('await product()'), 'the switch works while Stripe is down');
  assert.match(src, /setting\(\): Promise<[^>]+> \{\n  try \{\n    const r = await fetch\(URL0 \+ "\/rest\/v1\/studio_settings\?id=eq\.main&select=price_cents,currency,stripe_price,list_cents", \{ headers: SA \}\);/); /* 31 Dec 2026: with the list price */
});
test('member function: nobody pays twice; a running membership is never started again (31 Dec 2026)', async () => {
  const w = world({ subs: [{ id: 'sub_1', status: 'active', metadata: { lowi_kind: 'member', uid: U.plain }, items: { data: [{ price: { unit_amount: 9900, currency: 'eur' } }] } }] });
  assert.deepStrictEqual(await w.call('plain', { action: 'checkout' }), { status: 409, body: { error: 'already' } }); assert.strictEqual(w.st.checkout, null);
});
test('the SQL: a price row only the owner writes, readable by everyone without the Stripe id; a read-only check', () => {
  const q = R('supabase/tx/studio_price_20261220.sql'), flat = q.replace(/\s+/g, ' ');
  assert.match(flat, /alter table public\.studio_settings add column if not exists price_cents integer;/);
  assert.match(flat, /currency in \('eur', 'usd', 'gbp', 'chf'\)/);
  assert.match(flat, /if not public\.is_app_owner\(\) then raise exception 'owner only'; end if;/);
  assert.match(flat, /revoke all on function public\.studio_price_set\(integer, text, text\) from public, anon;/);
  assert.match(flat, /grant execute on function public\.studio_price\(\) to anon, authenticated, service_role;/);
  const read = q.slice(q.indexOf('function public.studio_price()'), q.indexOf('revoke all on function public.studio_price()'));
  assert.doesNotMatch(read, /stripe_price/, 'the public read never carries the Stripe id');
  assert.doesNotMatch(q, /grant select on public\.studio_settings|drop table|delete from/i);
  const look = R('supabase/tx/studio_price_check_20261220.sql').replace(/--[^\n]*/g, '').replace(/'[^']*'/g, "''");
  assert.doesNotMatch(look, /\b(insert|update|delete|create|alter|drop|grant|revoke|truncate|do)\b/i, 'the check only reads');
  assert.strictEqual((look.match(/;/g) || []).length, 1);
  assert.match(R('tools/sqltest/studio_price.mjs'), /the owner sets 14\.50 USD/);
});
test('written down: the decision, the screen, the contract, the tests', () => {
  assert.match(R('DECISIONS.md'), /## 20 Dec 2026: the Studio is open to look at, used by members who pay, at the owner's price/);
  assert.match(R('SCREEN_MAP.md'), /studio\/paywall\.js/);
  assert.match(R('DATA_CONTRACTS.md'), /studio_price_set/);
  assert.match(R('TESTING.md'), /studio-pay-20261220\.test\.cjs/);
  assert.match(R('ARCHITECTURE.md'), /studio\/paywall\.js/);
});
