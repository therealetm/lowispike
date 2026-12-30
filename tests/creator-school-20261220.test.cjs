'use strict';
/* 20 Dec 2026 Creator School (Emmanuel, 19 Dec 2026: "I want to sell the concept of make yourself your own everyday app ... people are
   always going to buy knowledge ... your own video school ... Maybe it should be a one-time purchase ... you buy it once and you own
   the keys forever to everything." / "Creator Studio is for content creation. Creator School is for money making.").
   The plain rules (studio/school-core.js), the real server code of supabase/functions/school and stripe-webhook in a pretend world
   (a small in-memory database, a pretend Stripe), the SQL's rules, and the page's wiring. No network. Every name here is invented. */
const test = require('node:test'), assert = require('node:assert'), vm = require('vm'), fs = require('fs'), path = require('path'), crypto = require('node:crypto');
const { edgeSource } = require('./lib-edge-source.cjs');
const R = (f) => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const C = require('../studio/school-core.js');
const UI = R('studio/school.js'), CSS = R('studio/school.css'), HOME = R('studio/home.js'), SH = R('studio/index.html'), FN = R('supabase/functions/school/index.ts'), WH = R('supabase/functions/stripe-webhook/index.ts');
const SQL = R('supabase/tx/school_20261220.sql'), CHECK = R('supabase/tx/school_check_20261220.sql');
const uid = (n) => '00000000-0000-4000-8000-' + String(n).padStart(12, '0');
const J = (x) => JSON.parse(JSON.stringify(x));
const L4 = () => [
  { id: uid(1), module: 'Module 1 · The idea', title: 'What is an everyday app?', body: 'Find one small problem.', video: 'https://youtu.be/abcdefghijk', secs: 540, steps: ['Write down three things.'] },
  { id: uid(2), module: 'Module 1 · The idea', title: 'Who do you build it for?', body: 'One person.', video: 'https://vimeo.com/123456789/abcdef1234', secs: 720, steps: [] },
  { id: uid(3), module: 'Module 2 · Build', title: 'Your first screen', body: 'Build it.', video: 'https://cdn.example.test/l3.mp4', secs: 3600, steps: ['Build the screen.'] },
  { id: uid(4), module: 'Module 3 · Sell', title: 'The price', body: '', video: '', secs: 0, steps: [] }];

/* ---------- the plain rules ---------- */
test('a lesson\'s video link plays inside the page: unlisted YouTube and Vimeo links and video files; anything else is a plain link; never http', () => {
  assert.deepStrictEqual(C.video('https://youtu.be/abcdefghijk'), { kind: 'youtube', src: 'https://www.youtube-nocookie.com/embed/abcdefghijk?autoplay=1&playsinline=1&rel=0&modestbranding=1' });
  for (const u of ['https://www.youtube.com/watch?v=abcdefghijk', 'https://youtube.com/watch?feature=share&v=abcdefghijk&t=3', 'https://m.youtube.com/shorts/abcdefghijk', 'https://www.youtube.com/embed/abcdefghijk?x=1', 'https://www.youtube.com/live/abcdefghijk'])
    assert.strictEqual(C.video(u).src.split('?')[0], 'https://www.youtube-nocookie.com/embed/abcdefghijk', u);
  assert.deepStrictEqual(C.video('https://vimeo.com/123456789/abcdef1234'), { kind: 'vimeo', src: 'https://player.vimeo.com/video/123456789?autoplay=1&playsinline=1&h=abcdef1234' }, 'an unlisted Vimeo link keeps its key');
  assert.strictEqual(C.video('https://player.vimeo.com/video/123456789?h=abcdef1234').src, 'https://player.vimeo.com/video/123456789?autoplay=1&playsinline=1&h=abcdef1234');
  assert.strictEqual(C.video('https://vimeo.com/123456789').src, 'https://player.vimeo.com/video/123456789?autoplay=1&playsinline=1');
  assert.deepStrictEqual(C.video('https://cdn.example.test/a/lesson.mp4?token=1'), { kind: 'file', src: 'https://cdn.example.test/a/lesson.mp4?token=1' });
  assert.strictEqual(C.video('https://example.test/watch/42').kind, 'link');
  for (const bad of ['', null, 'http://youtu.be/abcdefghijk', 'javascript:alert(1)', 'https://x.test/"><script>', 'ftp://bad', 'youtu.be/abcdefghijk', 'https://a.test/x y']) assert.deepStrictEqual(C.video(bad), { kind: '', src: '' }, String(bad));
});

test('the lessons sit under their module titles, numbered through the whole School', () => {
  const m = C.modules(L4());
  assert.deepStrictEqual(m.map((x) => x.name + ':' + x.lessons.map((l) => l.n).join(',')), ['Module 1 · The idea:1,2', 'Module 2 · Build:3', 'Module 3 · Sell:4']);
  assert.deepStrictEqual(C.modules([{ id: 'a', title: 'x' }]).map((x) => x.name), [''], 'a lesson without a module still shows');
  assert.deepStrictEqual(C.modules(null), []);
});

test('progress lives on the phone: how many are done, and the next one the person may open', () => {
  const l = L4().map((x, i) => Object.assign(x, { open: true }));
  assert.deepStrictEqual([C.progress(l, {}).done, C.progress(l, {}).total, C.progress(l, {}).next.id], [0, 4, uid(1)]);
  const p = C.progress(l, { [uid(1)]: 1, [uid(3)]: 1 }); assert.deepStrictEqual([p.done, p.next.id], [2, uid(2)]);
  assert.strictEqual(C.progress(l, { [uid(1)]: 1, [uid(2)]: 1, [uid(3)]: 1, [uid(4)]: 1 }).next, null);
  const locked = L4().map((x, i) => Object.assign(x, { open: i === 0 }));
  assert.strictEqual(C.progress(locked, { [uid(1)]: 1 }).next, null, 'a locked lesson is never "next"');
  assert.deepStrictEqual(C.prune({ [uid(1)]: 5, gone: 9 }, l), { [uid(1)]: 5 }, 'a deleted lesson leaves the count');
});

/* changed 30 Dec 2026 (the owner: "the only payment that I set up is monthly subscription for the Creator Studio and everything in the Creator
   Studio interface"): the School is no longer sold on its own, so buying, "Tell me when it opens" and "Sign in" became one button, "Get
   all lessons", which opens the Studio's paywall sheet. Before: free+wish, free+buy, free+signin, buy, wish, wished */
test('the ONE main button: the free lesson first, then "Get all lessons" (the Studio\'s monthly subscription); members continue', () => {
  const l = L4().map((x, i) => Object.assign(x, { open: i === 0 })), all = L4().map((x) => Object.assign(x, { open: true }));
  const B = (s) => { const b = C.button(s); return b.main + (b.second ? '+' + b.second : ''); };
  assert.strictEqual(B({ lessons: [], owner: true, member: true }), 'add', 'the owner of an empty School: Add your first lesson');
  assert.strictEqual(B({ lessons: [], member: true }), '');
  assert.strictEqual(B({ lessons: [] }), '', 'an empty School sells nothing');
  assert.strictEqual(B({ lessons: l, done: {} }), 'free+join');
  assert.strictEqual(B({ lessons: l, done: {}, selling: true, signed: true }), 'free+join', 'an old answer about a sale changes nothing');
  assert.strictEqual(B({ lessons: l, done: { [uid(1)]: 1 } }), 'join', 'after the free lesson the one button is the subscription');
  assert.strictEqual(B({ lessons: all, done: {}, member: true }), 'start');
  assert.strictEqual(B({ lessons: all, done: { [uid(1)]: 1 }, member: true }), 'continue', 'a member is never offered the subscription');
  assert.strictEqual(B({ lessons: all, done: { [uid(1)]: 1, [uid(2)]: 1, [uid(3)]: 1, [uid(4)]: 1 }, member: true }), 'again');
});
test('the price is written the way the language writes money, from the owner\'s number and currency only', () => {
  assert.match(C.price(49900, 'eur', 'en'), /^€499$/); assert.match(C.price(49900, 'eur', 'de'), /^499\s€$/); assert.match(C.price(49950, 'usd', 'en'), /499\.50/);
  assert.match(C.price(99900, 'GBP', 'es'), /999/);
  for (const bad of [[0, 'eur'], [49900, ''], [49900, 'xyz'], [null, 'eur']]) assert.strictEqual(C.price(bad[0], bad[1], 'en'), '', 'no price is shown instead of a made-up one');
  assert.deepStrictEqual([C.mins(0), C.mins(20), C.mins(540), C.mins(3600)], [0, 1, 9, 60]);
  for (const f of [UI, HOME, R('studio/school-core.js')]) assert.doesNotMatch(f, /499|999|49900|99900/, 'the price is not written into the app');
  assert.strictEqual((SQL.match(/49900/g) || []).length, 1, 'the founding price has exactly one default: the settings row');
  assert.doesNotMatch(FN, /49900|99900|\b499\b|\b999\b/);
});

test('the owner\'s lesson form is checked before it is sent: a title, an https video link, minutes, steps one per line', () => {
  assert.deepStrictEqual(C.lesson({ title: '  ' }), { ok: false, why: 'title' });
  assert.deepStrictEqual(C.lesson({ title: 'A', video: 'ftp://bad' }), { ok: false, why: 'video' });
  const r = C.lesson({ id: uid(9), title: '  Your   first customer ', module: ' Module 3 · Sell ', video: ' https://youtu.be/abcdefghijk ', minutes: '8,5', body: 'a\r\nb', steps: '1. Write to her.\n- Ask about the problem.\n\n• Listen.' });
  assert.deepStrictEqual(r, { ok: true, lesson: { module: 'Module 3 · Sell', title: 'Your first customer', body: 'a\nb', video: 'https://youtu.be/abcdefghijk', secs: 510, steps: ['Write to her.', 'Ask about the problem.', 'Listen.'], id: uid(9) } });
  assert.strictEqual(C.lesson({ title: 'x', steps: Array.from({ length: 20 }, (_, i) => 's' + i).join('\n') }).lesson.steps.length, 12);
  assert.strictEqual(C.lesson({ title: 'x' }).lesson.id, undefined, 'a new lesson has no id');
  assert.deepStrictEqual(C.move(['a', 'b', 'c'], 'b', -1), ['b', 'a', 'c']); assert.deepStrictEqual(C.move(['a', 'b', 'c'], 'b', 1), ['a', 'c', 'b']);
  assert.deepStrictEqual(C.move(['a', 'b', 'c'], 'a', -1), ['a', 'b', 'c']); assert.deepStrictEqual(C.move(['a', 'b', 'c'], 'c', 1), ['a', 'b', 'c']); assert.deepStrictEqual(C.move(['a'], 'zz', 1), ['a']);
});

/* ---------- the real server code in a pretend world ---------- */
const SB = 'https://fixture.supabase.test', SRK = 'service-key', ANONK = 'anon-key', WHS = 'whsec_fixture';
const USERS = { own: { id: uid(7001), email: 'owner@example.test' }, ann: { id: uid(7002), email: 'ann@example.test' }, bob: { id: uid(7003), email: 'bob@example.test' }, guest: { id: uid(7004), is_anonymous: true } };
function world(o) {
  o = o || {};
  const T = { school_settings: o.noSql ? null : [{ id: 'main', price_cents: 49900, currency: 'eur', later_cents: 99900, selling: !!o.selling }], school_lessons: (o.lessons || L4()).map((l, i) => Object.assign({ pos: i + 1, created_at: '2026-12-20T10:00:0' + i + 'Z' }, l)), school_access: [] };
  const log = { stripe: [], sessions: {} }; let seq = 0;
  const json = (b, s) => new Response(JSON.stringify(b), { status: s || 200, headers: { 'content-type': 'application/json' } });
  async function fetchX(url, init) {
    init = init || {}; const u = new URL(String(url)), h = init.headers || {}, auth = String(h.Authorization || h.authorization || ''), tok = auth.replace(/^Bearer /, ''), body = init.body && typeof init.body === 'string' ? JSON.parse(init.body) : null, m = init.method || 'GET';
    if (u.host === 'api.stripe.com') {
      const p = u.pathname.replace('/v1/', '');
      if (m === 'POST' && p === 'checkout/sessions') { const f = Object.fromEntries(init.body); log.stripe.push(f); const id = 'cs_test_' + String(++seq).padStart(8, '0');
        log.sessions[id] = { id, mode: f.mode, payment_status: 'unpaid', amount_total: +f['line_items[0][price_data][unit_amount]'], currency: f['line_items[0][price_data][currency]'], metadata: { uid: f['metadata[uid]'], lowi_kind: f['metadata[lowi_kind]'] }, client_reference_id: f.client_reference_id };
        return json({ id, url: 'https://checkout.stripe.test/pay/' + id }); }
      if (m === 'GET' && p.startsWith('checkout/sessions/')) { const s = log.sessions[p.split('/')[2]]; return s ? json(s) : json({ error: { message: 'No such session' } }, 404); }
      return json({}, 404);
    }
    if (u.pathname === '/auth/v1/user') { const usr = USERS[tok]; return usr ? json(usr) : json({ msg: 'bad token' }, 401); }
    if (u.pathname === '/rest/v1/rpc/is_app_owner') return json(tok === 'own');
    if (u.pathname === '/rest/v1/rpc/studio_open') return json(!o.pay);   /* o.pay: the owner's switch "People have to pay" is on */
    if (u.pathname === '/rest/v1/rpc/is_studio_member') return json(tok === 'own' || tok === o.member || (!o.pay && !!USERS[tok] && !USERS[tok].is_anonymous));
    const sr = tok === SRK; if (!sr) return json({ message: 'permission denied' }, 401);   /* everything else is the service role's */
    if (u.pathname === '/rest/v1/rpc/school_paid_apply') {   /* as in supabase/tx/school_20261220.sql */
      if (!body.p_session || !body.p_uid) return json(false);
      if (T.school_access.some((a) => a.session === body.p_session)) return json(true);
      if (!Object.values(USERS).some((x) => x.id === body.p_uid)) return json(false);
      const a = T.school_access.find((x) => x.user_id === body.p_uid);
      if (a) { a.how = 'paid'; a.session = a.session || body.p_session; } else T.school_access.push({ user_id: body.p_uid, how: 'paid', session: body.p_session, amount: body.p_amount, currency: body.p_currency });
      return json(true);
    }
    if (u.pathname === '/rest/v1/rpc/school_lessons_order') { body.p_ids.forEach((id, i) => { const l = T.school_lessons.find((x) => x.id === id); if (l) l.pos = i + 1; }); return json(body.p_ids.length); }
    const name = u.pathname.replace('/rest/v1/', ''), rows = T[name]; if (!rows) return json({ message: 'relation does not exist' }, 404);
    const eq = {}; u.searchParams.forEach((v, k) => { if (/^eq\./.test(v)) eq[k] = v.slice(3); });
    const hit = (r) => Object.keys(eq).every((k) => String(r[k]) === eq[k]);
    if (m === 'GET') { let out = rows.filter(hit); const ord = u.searchParams.get('order') || ''; if (/^pos\.desc/.test(ord)) out = out.slice().sort((a, b) => b.pos - a.pos); else if (/^pos\.asc/.test(ord)) out = out.slice().sort((a, b) => a.pos - b.pos || String(a.created_at).localeCompare(String(b.created_at)));
      const lim = +u.searchParams.get('limit') || 0; return json(J(lim ? out.slice(0, lim) : out)); }
    if (m === 'POST') { const key = u.searchParams.get('on_conflict'), old = key && rows.find((r) => r[key] === body[key]);
      if (old) { if (/merge-duplicates/.test(h.Prefer || '')) Object.assign(old, body); return json([old], 201); }
      const row = Object.assign(name === 'school_lessons' ? { id: uid(9000 + ++seq), created_at: '2026-12-21T00:00:00Z' } : {}, body); rows.push(row); return json([row], 201); }
    if (m === 'PATCH') { const out = rows.filter(hit); out.forEach((r) => Object.assign(r, body)); return json(J(out)); }
    if (m === 'DELETE') { for (let i = rows.length - 1; i >= 0; i--) if (hit(rows[i])) rows.splice(i, 1); return json([]); }
    return json({}, 400);
  }
  function load(file, extraEnv) {
    let handler = null; const env = Object.assign({ SUPABASE_URL: SB, SUPABASE_ANON_KEY: ANONK, SUPABASE_SERVICE_ROLE_KEY: SRK, STRIPE_SECRET_KEY: o.noStripe ? '' : 'sk_test_fixture', STRIPE_WEBHOOK_SECRET: WHS }, extraEnv || {});
    const ctx = { Deno: { env: { get: (k) => env[k] }, serve: (fn) => { handler = fn; } }, fetch: fetchX, Response, Request, Headers, URL, URLSearchParams, TextEncoder, TextDecoder, console: { error() { }, log() { } }, crypto: crypto.webcrypto, Uint8Array, Date, JSON, Math, Promise, Array, Object, String, Number, RegExp, Error };
    ctx.globalThis = ctx; vm.runInNewContext(edgeSource(file), ctx);
    return handler;
  }
  const school = load('supabase/functions/school/index.ts'), hook = load('supabase/functions/stripe-webhook/index.ts');
  const call = async (who, body) => { const r = await school(new Request(SB + '/functions/v1/school', { method: 'POST', headers: Object.assign({ 'content-type': 'application/json' }, { authorization: 'Bearer ' + (who || ANONK) }), body: JSON.stringify(body) })); return { status: r.status, j: await r.json() }; };
  const webhook = async (event, secret) => { const body = JSON.stringify(event), t = Math.floor(Date.now() / 1000), sig = crypto.createHmac('sha256', secret || WHS).update(t + '.' + body).digest('hex');
    const r = await hook(new Request(SB + '/functions/v1/stripe-webhook', { method: 'POST', headers: { 'stripe-signature': 't=' + t + ',v1=' + sig }, body })); return { status: r.status, text: await r.text() }; };
  return { T, log, call, webhook };
}

/* changed 30 Dec 2026: the School follows the Creator Studio's one switch (before: always open, 29 Dec; the price rows are not sent any more) */
test('server: while the Studio is free, every lesson leaves the server whole for everyone', async () => {
  const W = world();
  for (const who of ['', 'ann', 'guest']) {
    const r = await W.call(who, { action: 'home' });
    assert.strictEqual(r.status, 200); assert.deepStrictEqual([r.j.member, r.j.owner, r.j.signed, r.j.selling], [true, false, who === 'ann', false], who || 'visitor');
    assert.deepStrictEqual(r.j.lessons.map((l) => l.open), [true, true, true, true]); assert.ok(r.j.lessons.every((l) => l.free === true && typeof l.body === 'string' && typeof l.video === 'string' && Array.isArray(l.steps)), 'every lesson open and whole');
    assert.deepStrictEqual([r.j.lessons[0].video, r.j.lessons[0].body, r.j.lessons[0].steps], ['https://youtu.be/abcdefghijk', 'Find one small problem.', ['Write down three things.']]);
    for (const k of ['cents', 'currency', 'later', 'stripe', 'open']) assert.strictEqual(r.j[k], undefined, 'the School has no price of its own: ' + k);
  }
  const o = await W.call('own', { action: 'home' });
  assert.deepStrictEqual([o.j.member, o.j.owner, o.j.lessons.every((l) => l.open && typeof l.video === 'string')], [true, true, true]);
});

test('server: while people pay for the Studio, the first lesson is free and the rest reaches only members, the owner and old keys', async () => {
  const W = world({ pay: true, member: 'bob' });
  for (const who of ['', 'ann', 'guest']) {
    const r = await W.call(who, { action: 'home' });
    assert.deepStrictEqual([r.status, r.j.member, r.j.lessons.map((l) => l.open), r.j.lessons.map((l) => l.free)], [200, false, [true, false, false, false], [true, false, false, false]], who || 'visitor');
    assert.ok(r.j.lessons[0].video && r.j.lessons[0].body, 'the free one is whole');
    for (const l of r.j.lessons.slice(1)) { assert.deepStrictEqual(Object.keys(l).sort(), ['free', 'id', 'module', 'open', 'secs', 'title'], 'no text, no link and no steps of a locked lesson leave the server'); assert.ok(l.title); }
  }
  for (const who of ['bob', 'own']) { const r = await W.call(who, { action: 'home' }); assert.deepStrictEqual([r.j.member, r.j.lessons.every((l) => l.open && typeof l.video === 'string')], [true, true], who); }
  W.T.school_access.push({ user_id: USERS.ann.id, how: 'gift' });
  assert.strictEqual((await W.call('ann', { action: 'home' })).j.lessons.every((l) => l.open), true, 'keys given earlier keep working');
});

test('server: nothing can be bought while the sale is closed, without a real account, or twice', async () => {
  const W = world();
  assert.deepStrictEqual((await W.call('ann', { action: 'checkout' })).j, { error: 'closed' });
  assert.deepStrictEqual([(await W.call('', { action: 'checkout' })).status, (await W.call('guest', { action: 'checkout' })).j.error], [401, 'sign_in']);
  assert.strictEqual(W.log.stripe.length, 0);
  const S = world({ selling: true, noStripe: true });
  assert.strictEqual((await S.call('ann', { action: 'home' })).j.selling, false, 'open but no payment key on the server: not for sale');
  assert.deepStrictEqual((await S.call('ann', { action: 'checkout' })).j, { error: 'closed' });
  const O = world({ selling: true }); assert.deepStrictEqual((await O.call('own', { action: 'checkout' })).j, { error: 'have' });
});

test('server: one payment, no subscription, at the owner\'s price; the webhook gives the keys once, for good', async () => {
  const W = world({ selling: true });
  assert.strictEqual((await W.call('ann', { action: 'home' })).j.selling, false, 'no school paywall: pricing lives at the Creator door');
  const c = await W.call('ann', { action: 'checkout' });
  assert.strictEqual(c.status, 200); assert.match(c.j.url, /^https:\/\/checkout\.stripe\.test\/pay\/cs_test_/);
  const f = W.log.stripe[0];
  assert.strictEqual(f.mode, 'payment'); assert.doesNotMatch(JSON.stringify(f), /recurring|subscription/);
  assert.deepStrictEqual([f['line_items[0][price_data][unit_amount]'], f['line_items[0][price_data][currency]'], f['line_items[0][quantity]']], ['49900', 'eur', '1']);
  assert.deepStrictEqual([f['metadata[uid]'], f['metadata[lowi_kind]'], f.client_reference_id, f.customer_email], [USERS.ann.id, 'school', USERS.ann.id, 'ann@example.test']);
  assert.strictEqual(f.success_url, 'https://lowispike.com/studio/?school_cs={CHECKOUT_SESSION_ID}'); assert.strictEqual(f.cancel_url, 'https://lowispike.com/studio/#school');
  const id = Object.keys(W.log.sessions)[0], s = W.log.sessions[id];
  /* opening the checkout gives nothing */
  assert.strictEqual((await W.call('ann', { action: 'home' })).j.member, true, 'open for everyone even before any checkout'); assert.strictEqual(W.T.school_access.length, 0);
  /* an unpaid session, a wrong signature, another kind of checkout: nothing */
  assert.strictEqual((await W.webhook({ type: 'checkout.session.completed', data: { object: s } })).status, 200); assert.strictEqual(W.T.school_access.length, 0);
  assert.strictEqual((await W.webhook({ type: 'checkout.session.completed', data: { object: Object.assign({}, s, { payment_status: 'paid' }) } }, 'whsec_wrong')).status, 400); assert.strictEqual(W.T.school_access.length, 0);
  await W.webhook({ type: 'checkout.session.completed', data: { object: { id: 'cs_test_sub', mode: 'subscription', payment_status: 'paid', metadata: { uid: USERS.ann.id, lowi_kind: 'school' } } } }); assert.strictEqual(W.T.school_access.length, 0, 'a subscription never gives the keys');
  await W.webhook({ type: 'checkout.session.completed', data: { object: { id: 'cs_test_cr', mode: 'payment', payment_status: 'paid', metadata: { uid: USERS.ann.id, credits: '0' } } } }); assert.strictEqual(W.T.school_access.length, 0, 'an AI credits checkout is not the School');
  /* paid */
  s.payment_status = 'paid';
  assert.strictEqual((await W.webhook({ type: 'checkout.session.completed', data: { object: s } })).status, 200);
  assert.deepStrictEqual(J(W.T.school_access), [{ user_id: USERS.ann.id, how: 'paid', session: id, amount: 49900, currency: 'eur' }]);
  await W.webhook({ type: 'checkout.session.completed', data: { object: s } }); assert.strictEqual(W.T.school_access.length, 1, 'Stripe sending it again changes nothing');
  const h = await W.call('ann', { action: 'home' });
  assert.deepStrictEqual([h.j.member, h.j.lessons.every((l) => l.open), h.j.lessons[1].video], [true, true, 'https://vimeo.com/123456789/abcdef1234']);
  assert.strictEqual((await W.call('bob', { action: 'home' })).j.member, true, 'open for everyone; pricing lives at the Creator door');
  assert.deepStrictEqual((await W.call('ann', { action: 'checkout' })).j, { error: 'have' }, 'nobody pays twice');
});

test('server: back from the checkout the session is read from Stripe; only a paid School session of this very person gives the keys', async () => {
  const W = world({ selling: true });
  await W.call('ann', { action: 'checkout' }); const id = Object.keys(W.log.sessions)[0];
  assert.deepStrictEqual((await W.call('ann', { action: 'confirm', cs: id })).j, { ok: true, member: false }, 'not paid yet');
  assert.strictEqual((await W.call('ann', { action: 'confirm', cs: 'cs_test_nope0000' })).j.member, false);
  assert.strictEqual((await W.call('ann', { action: 'confirm', cs: '../../x' })).status, 400);
  W.log.sessions[id].payment_status = 'paid';
  assert.deepStrictEqual((await W.call('bob', { action: 'confirm', cs: id })).j, { ok: true, member: false }, 'someone else\'s paid session is worth nothing');
  assert.strictEqual((await W.call('', { action: 'confirm', cs: id })).status, 401);
  assert.strictEqual(W.T.school_access.length, 0);
  assert.deepStrictEqual((await W.call('ann', { action: 'confirm', cs: id })).j, { ok: true, member: true });
  assert.deepStrictEqual(W.T.school_access.map((a) => a.user_id + ' ' + a.how), [USERS.ann.id + ' paid']);
  /* a session that only claims to be the School's (no kind, a subscription) */
  const src = edgeSource('supabase/functions/school/index.ts'), ctx = {}; vm.runInNewContext(src.slice(src.indexOf('// SCHOOLCORE START'), src.indexOf('// SCHOOLCORE END')) + ';this.paidFor=paidFor;', Object.assign(ctx, { CUR: ['eur'] }));
  const ok = { payment_status: 'paid', mode: 'payment', metadata: { lowi_kind: 'school', uid: 'u1' } };
  assert.strictEqual(ctx.paidFor(ok, 'u1'), true);
  for (const bad of [Object.assign({}, ok, { payment_status: 'unpaid' }), Object.assign({}, ok, { mode: 'subscription' }), Object.assign({}, ok, { metadata: { uid: 'u1' } }), Object.assign({}, ok, { metadata: { lowi_kind: 'member', uid: 'u1' } }), null, {}]) assert.strictEqual(ctx.paidFor(bad, 'u1'), false);
  assert.strictEqual(ctx.paidFor(ok, 'u2'), false); assert.strictEqual(ctx.paidFor(Object.assign({}, ok, { metadata: { lowi_kind: 'school', uid: '' } }), ''), false);
});

test('server: only the owner adds, edits, orders and deletes lessons, sets the price and gives access', async () => {
  const W = world();
  for (const who of ['', 'ann', 'guest']) for (const a of ['save', 'del', 'order', 'settings', 'give', 'people'])
    assert.deepStrictEqual([(await W.call(who, { action: a, lesson: { title: 'x' }, id: uid(1), ids: [uid(1)], cents: 100, currency: 'eur', uid: USERS.ann.id, on: true })).status], [403], who + ' ' + a);
  assert.strictEqual(W.T.school_lessons.length, 4); assert.strictEqual(W.T.school_access.length, 0); assert.strictEqual(W.T.school_settings[0].price_cents, 49900);
  assert.deepStrictEqual((await W.call('ann', { action: 'nope' })).j, { error: 'bad_action' });
  /* add */
  assert.strictEqual((await W.call('own', { action: 'save', lesson: { title: '' } })).j.error, 'bad_lesson');
  assert.strictEqual((await W.call('own', { action: 'save', lesson: { title: 'x', video: 'http://insecure.test/v' } })).j.error, 'bad_lesson');
  const a = await W.call('own', { action: 'save', lesson: { title: ' Your first customer ', module: 'Module 3 · Sell', video: 'https://youtu.be/zyxwvutsrqp', secs: 510.4, steps: ['Write to her.', '', 7], body: 'x'.repeat(5000), extra: 'ignored' } });
  assert.strictEqual(a.status, 200); const row = W.T.school_lessons.find((l) => l.id === a.j.id);
  assert.deepStrictEqual([row.title, row.module, row.secs, row.steps, row.body.length, row.pos, row.extra], ['Your first customer', 'Module 3 · Sell', 510, ['Write to her.', '7'], 4000, 5, undefined]);
  /* edit */
  assert.strictEqual((await W.call('own', { action: 'save', lesson: { id: 'not-an-id', title: 'x' } })).j.error, 'bad_id');
  assert.strictEqual((await W.call('own', { action: 'save', lesson: { id: uid(555), title: 'x' } })).status, 404);
  await W.call('own', { action: 'save', lesson: { id: uid(2), title: 'Who is it for?', module: 'Module 1 · The idea', video: '', secs: 60, steps: [] } });
  assert.deepStrictEqual([W.T.school_lessons.find((l) => l.id === uid(2)).title, W.T.school_lessons.find((l) => l.id === uid(2)).video], ['Who is it for?', '']);
  /* order: the first in the list is the free one */
  assert.strictEqual((await W.call('own', { action: 'order', ids: [uid(2), 'x'] })).j.error, 'bad_ids');
  await W.call('own', { action: 'order', ids: [uid(2), uid(1), uid(3), uid(4), a.j.id] });
  const v = await W.call('ann', { action: 'home' }); assert.deepStrictEqual(v.j.lessons.map((l) => l.id.slice(-1) + (l.open ? '+' : '-')), ['2+', '1+', '3+', '4+', a.j.id.slice(-1) + '+']);
  /* delete */
  await W.call('own', { action: 'del', id: a.j.id }); assert.strictEqual(W.T.school_lessons.length, 4);
  /* the price */
  for (const bad of [{ cents: 50, currency: 'eur' }, { cents: 49900, currency: 'btc' }, { cents: 'abc', currency: 'eur' }, { cents: 99999999, currency: 'eur' }]) assert.strictEqual((await W.call('own', Object.assign({ action: 'settings' }, bad))).j.error, 'bad_price');
  const s = await W.call('own', { action: 'settings', cents: 59900, currency: 'USD', later: 100, selling: true });
  assert.deepStrictEqual([s.j.cents, s.j.currency, s.j.later, s.j.open, s.j.selling], [59900, 'usd', 0, true, true], 'a later price that is not higher is not shown');
  assert.deepStrictEqual(J(W.T.school_settings.map((r) => [r.price_cents, r.currency, r.later_cents, r.selling])), [[59900, 'usd', null, true]]);
  await W.call('ann', { action: 'checkout' }); assert.strictEqual(W.log.stripe[0]['line_items[0][price_data][unit_amount]'], '59900', 'the checkout uses the new price at once');
});

test('server: the owner gives someone the keys free and can take a gift back; a paid key is never taken away', async () => {
  const W = world({ selling: true });
  assert.strictEqual((await W.call('own', { action: 'give', uid: 'x', on: true })).j.error, 'bad_uid');
  await W.call('own', { action: 'give', uid: USERS.bob.id, on: true }); await W.call('own', { action: 'give', uid: USERS.bob.id, on: true });
  assert.deepStrictEqual(J(W.T.school_access), [{ user_id: USERS.bob.id, how: 'gift' }]);
  assert.strictEqual((await W.call('bob', { action: 'home' })).j.member, true);
  assert.deepStrictEqual((await W.call('own', { action: 'people' })).j.people, [{ id: USERS.bob.id, how: 'gift' }]);
  await W.call('own', { action: 'give', uid: USERS.bob.id, on: false }); assert.strictEqual((await W.call('bob', { action: 'home' })).j.member, true, 'gift taken back, School still open for everyone');
  /* paid stays */
  await W.call('ann', { action: 'checkout' }); const id = Object.keys(W.log.sessions)[0]; W.log.sessions[id].payment_status = 'paid'; await W.call('ann', { action: 'confirm', cs: id });
  await W.call('own', { action: 'give', uid: USERS.ann.id, on: false });
  assert.strictEqual((await W.call('ann', { action: 'home' })).j.member, true);
  /* a gift that is paid for later becomes paid */
  await W.call('own', { action: 'give', uid: USERS.bob.id, on: true });
  await W.webhook({ type: 'checkout.session.completed', data: { object: { id: 'cs_test_bob00001', mode: 'payment', payment_status: 'paid', amount_total: 49900, currency: 'eur', metadata: { uid: USERS.bob.id, lowi_kind: 'school' } } } });
  await W.call('own', { action: 'give', uid: USERS.bob.id, on: false }); assert.strictEqual((await W.call('bob', { action: 'home' })).j.member, true);
});

test('server: before its SQL is in, the function says "not ready" and nothing else; the other checkouts of the webhook are untouched', async () => {
  const W = world({ noSql: true });
  assert.deepStrictEqual([(await W.call('ann', { action: 'home' })).status, (await W.call('ann', { action: 'home' })).j.error], [503, 'not_ready']);
  assert.match(WH, /const uid = String\(s\.metadata\?\.uid \|\| s\.client_reference_id \|\| ""\), credits = Math\.max\(0, Math\.min\(10000, Number\(s\.metadata\?\.credits\) \|\| 0\)\);/, 'the AI credits path is as it was');
  assert.ok(WH.indexOf('s.metadata?.lowi_kind === "school"') < WH.indexOf('credit_purchase_apply') && WH.indexOf('s.metadata?.lowi_kind === "school"') > WH.indexOf('s.payment_status !== "paid"'), 'the School branch runs after the paid check');
  assert.doesNotMatch(FN, /service_role[^"]*=\s*"ey|sk_live|sk_test|whsec_/, 'no secrets in the function');
});

/* ---------- the database rules ---------- */
test('SQL: three tables with row level security; lessons and settings are closed; a person reads only their own key and writes nothing', () => {
  for (const t of ['school_settings', 'school_lessons', 'school_access']) {
    assert.match(SQL, new RegExp('alter table public\\.' + t + ' enable row level security;'), t);
    assert.match(SQL, new RegExp('revoke all on public\\.' + t + ' from public, anon, authenticated;'), t);
  }
  assert.deepStrictEqual(SQL.match(/^grant [^\n]* on public\.school_\w+ to [^\n]*$/gm), ['grant select on public.school_access to authenticated;'], 'the one grant: read (your own row)');
  assert.match(SQL, /create policy school_access_own on public\.school_access for select to authenticated using \(user_id = \(select auth\.uid\(\)\)\);/);
  assert.strictEqual((SQL.match(/create policy/g) || []).length, 1);
  assert.match(SQL, /user_id uuid primary key references auth\.users \(id\) on delete cascade/, 'a deleted account takes its row with it');
  assert.match(SQL, /how text not null check \(how in \('paid', 'gift'\)\)/); assert.match(SQL, /session text unique/);
  assert.doesNotMatch(SQL.slice(SQL.indexOf('create table if not exists public.school_access'), SQL.indexOf('alter table public.school_access')), /until|expires|ends/, 'the keys have no end date');
  assert.match(SQL, /selling boolean not null default false/, 'the sale starts closed');
  for (const f of ['school_paid_apply(text, uuid, integer, text)', 'school_lessons_order(uuid[])']) {
    assert.ok(SQL.includes('revoke all on function public.' + f + ' from public, anon, authenticated;'), f); assert.ok(SQL.includes('grant execute on function public.' + f + ' to service_role;'), f);
  }
  assert.strictEqual((SQL.match(/security definer set search_path = ''/g) || []).length, 2);
  assert.match(SQL, /if exists \(select 1 from public\.school_access a where a\.session = p_session\) then return true; end if;/, 'once per session');
  assert.match(SQL, /video = '' or \(video ~ '\^https:\/\/' and char_length\(video\) <= 500\)/);
  assert.doesNotMatch(SQL, /drop table|truncate|delete from/i, 'safe to run twice');
  assert.match(CHECK, /^-- read-only/); assert.doesNotMatch(CHECK, /^\s*(insert|update|delete|create|alter|drop|grant|revoke)\b/im); assert.strictEqual((CHECK.replace(/^--.*$/gm, '').match(/;/g) || []).length, 1, 'one statement');
});

/* ---------- the page ---------- */
test('the School is a page inside the Creator Studio: one door, loaded before the screen, nothing on Home', () => {
  const at = (s) => SH.indexOf('<script src="' + s);
  assert.ok(at('school-core.js?v=') > at('pages.js?v=') && at('school.js?v=') > at('school-core.js?v=') && at('school.js?v=') > at('member.js?v=') && at('school.js?v=') < at('home.js?v='), 'pages.js, school-core.js, school.js, then home.js');
  assert.match(SH, /<link rel="stylesheet" href="school\.css\?v=\d+">/);
  assert.match(HOME, /function schoolRow\(\) \{ var SC = W\.StudioSchool; if \(!SC \|\| !SC\.open\) return ''; IC\.school = IC\.school \|\| SC\.icon\(\); return row\('school', 'school', SC\.title\(\), SC\.sub\(\)\); \}/);
  assert.match(HOME, /if \(k === 'school'\) return W\.StudioSchool && W\.StudioSchool\.open\(\);/);
  /* changed 20 Dec 2026 (Emmanuel: "Creator School is so random. Why didn't you just put it in the menu bar next to Swipe File, Studio,
     and Download?"): in the tab the School is no longer a full-width row under the top bar but the bar's fourth tab
     (tests/studio-nav-20261220.test.cjs pins the tab) */
  const hub = HOME.slice(HOME.indexOf('function hubPaint()'), HOME.indexOf('function camHTML()'));
  assert.doesNotMatch(hub, /st-scs|schoolRow/, 'in the tab: no row under the top bar any more');
  /* changed 27 Dec 2026 (Remix, DECISIONS.md "27 Dec 2026: Remix"): the School is still the first row; the AI group (Remix, AI credits)
     now stands between it and About you. Before: /h \+= schoolRow\(\) \+ row\('about'/ */
  assert.match(HOME, /h \+= schoolRow\(\) \+ aiRows\(false\) \+ row\('about'/, 'on the Studio\'s own page: the first row');
  assert.strictEqual((HOME.match(/schoolRow\(\)/g) || []).length, 2, 'one door per screen (the function, the rows; in the tab it is a tab)');
  const rail = HOME.slice(HOME.indexOf('function railHTML()'), HOME.indexOf('function swipeHost()')); assert.match(rail, /tabB\('school'/, 'the top bar has the School as its fourth tab');
  for (const f of ['index.html', 'apple-ui.js', 'home-orbit-v2.js', 'world-home-core.js']) assert.doesNotMatch(R(f), /StudioSchool|school\.js|Creator School/, f + ': nothing on Home');
  for (const id of ['school', 'sclesson', 'scman', 'scedit']) assert.ok(UI.includes("page('" + id + "'"), id + ' is a page of the Studio\'s stack (Back goes one step)');
  for (const id of ['scprice', 'scgive', 'oPrice', 'oGive']) assert.ok(!UI.includes("'" + id + "'"), id + ': no price page and no free access of its own (30 Dec 2026)');
  assert.match(UI, /function page\(id, o\) \{ var el = P\.push\(id, o\); backFix\(\); return el; \}/);
});

test('the page never unlocks by itself: the keys, the price and the lessons come from the server; the phone keeps only progress', () => {
  assert.doesNotMatch(UI, /ST\.member = true|member: true|ST\.owner = true/, 'nothing here says "you are a member"');
  assert.match(UI, /ST\.member = !!j\.member; ST\.owner = !!j\.owner;/);
  const keys = [...new Set(UI.match(/'lowi\.school\.[a-z.0-9]+'/g))].sort();
  assert.deepStrictEqual(keys, ["'lowi.school.cache.v1'", "'lowi.school.done.v1'", "'lowi.school.steps.v1'", "'lowi.school.wish'"]);
  assert.match(UI, /localStorage\.removeItem\('lowi\.school\.wish'\)/, 'the old wish is only cleared away');
  assert.match(UI, /if \(c && c\.uid === uid\(\) && c\.a && Array\.isArray\(c\.a\.lessons\)\) take\(c\.a, true\);/, 'the copy from the last visit belongs to one account');
  /* changed 30 Dec 2026: the School sells nothing itself; every way to the lessons is the Studio's one paywall sheet with the owner's monthly price */
  assert.doesNotMatch(UI, /action: '(checkout|confirm|settings|give|people)'|K_WISH|data-sc="(buy|wish|signin)/);
  assert.match(UI, /function join\(\) \{ return !!\(W\.StudioPaywall && W\.StudioPaywall\.show\('ai'\)\); \}/);
  assert.match(UI, /function priceNow\(\) \{ var s = W\.StudioMember && W\.StudioMember\.state \? W\.StudioMember\.state\(\) : \{\}; return C\.price\(s\.cents, s\.currency, L\); \}/);
  /* a locked lesson cannot be opened, and the video loads only when Play is tapped */
  assert.match(UI, /if \(!x\.open\) \{ if \(!join\(\)\) say\(t\('lockMsg'\)\); return; \}/);
  const les = UI.slice(UI.indexOf('function lessonHTML(x)'), UI.indexOf('function openLesson(id)')); assert.doesNotMatch(les, /<iframe|<video/, 'no player in the page until Play');
  assert.match(UI, /f\.setAttribute\('referrerpolicy', 'strict-origin-when-cross-origin'\)/);
  /* an older server: the School shows itself empty and closed */
  assert.match(UI, /function isOld\(e\) \{ var m = String\(e && e\.message \|\| ''\); return m === 'bad_action' \|\| m === 'not_ready' \|\| \(e && \(e\.status === 404 \|\| e\.status === 503\)\); \}/);
  /* everything the owner or the server wrote is escaped on its way into the page */
  for (const raw of [/\+ x\.title \+ '</, /\+ x\.body \+/, /\+ mo\.name \+ '</, /\+ u\.name \+ '</, /\+ s \+ '<\/span>/]) assert.doesNotMatch(UI, raw);
  assert.doesNotMatch(UI, /innerHTML = [a-z]\.(title|body|module)\b/);
});

test('copy: English, German and Spanish for every line; the four levels; no promise of income; no model names', () => {
  const T = UI.slice(UI.indexOf('var T = {'), UI.indexOf('function t(k, o)'));
  const rows = T.match(/\b[A-Za-z0-9]+: \[[^\]]*\]/g) || []; assert.ok(rows.length > 70, 'the strings were found: ' + rows.length);
  for (const r of rows) { const n = (r.match(/'(?:[^'\\]|\\.)*'/g) || []).length; assert.strictEqual(n, 3, r.slice(0, 60)); }
  const used = [...new Set([...UI.matchAll(/\bt\('([A-Za-z0-9]+)'[,)]/g)].map((m) => m[1]))];
  for (const k of used) assert.match(T, new RegExp('\\b' + k + ': \\['), 'string ' + k);
  for (const k of ['l1', 'l1s', 'l2', 'l2s', 'l3', 'l3s', 'l4', 'l4s']) assert.match(T, new RegExp('\\b' + k + ': \\['), k);
  assert.match(T, /l1: \['Free', 'Kostenlos', 'Gratis'\], l1s: \['Your companion and the game'/);
  assert.match(T, /l2: \['Pay what you want'[^\]]*\], l2s: \['The food community'/);
  assert.match(T, /l3: \['Creator Studio'[^\]]*\], l3s: \['Small monthly price: make your content'/);
  assert.match(T, /l4: \['Creator School'[^\]]*\], l4s: \['Part of the Studio: learn to sell your own app'/);
  assert.match(T, /bJoin: \['Get all lessons', 'Alle Lektionen holen', 'Consigue todas las lecciones'\]/);
  assert.match(T, /bAdd: \['Add your first lesson'/);
  assert.match(T, /joinNote: \['Part of the Creator Studio: \{p\} a month for everything in it\.'/);
  assert.match(T, /honest: \['You learn the steps\. What you earn depends on you; nothing is promised\.'/);
  assert.doesNotMatch(T, /guarante|garantier|garantiz|get rich|reich werden|hazte rico|passive income|passives Einkommen|ingresos pasivos|\d+\s?[k€$]\s?(a|per|pro|al)\s?(month|Monat|mes)|you will earn|du wirst verdienen|ganarás/i);
  for (const s of [UI, CSS, R('studio/school-core.js'), FN, SQL]) assert.doesNotMatch(s, /gemini|gpt-|claude|openai/i);
  assert.doesNotMatch(UI + FN + SQL, /—/, 'no long dashes in copy');
});

test('look and feel: touch targets, focus rings, reduced motion, the round Back on the camera page', () => {
  assert.match(CSS, /\.sc-mini\{[^}]*width:44px;height:44px/); assert.match(CSS, /\.sc-hbtn\{[^}]*width:44px;height:44px/); assert.match(CSS, /\.sc-step\{[^}]*min-height:52px/);
  /* changed 29 Dec 2026 (the bento box): the buttons are ../bento.css .bx-btn. Before: .sc-cta .ld-btn */
  assert.match(CSS, /\.sc-cta \.bx-btn\{min-height:52px/);
  assert.match(CSS, /\.sc-l:focus-visible,[^{]*\{outline:2px solid var\(--sc-acc\);outline-offset:2px\}/);
  assert.match(CSS, /@media \(prefers-reduced-motion:reduce\)\{\.sc-bar i\{transition:none\}[^@]*transform:none\}\}/);
  assert.doesNotMatch(CSS, /animation:|@keyframes/, 'nothing moves by itself');
  assert.match(UI, /role="progressbar"/); assert.match(UI, /role="checkbox" aria-checked="/);
  assert.match(UI, /class="sc-hbtn sc-back" data-sc="back" aria-label="/);
  assert.match(UI, /if \(!C \|\| !P \|\| W\.StudioSchool\) return;/, 'loading it twice does nothing');
});
