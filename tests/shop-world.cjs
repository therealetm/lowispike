/* 31 Dec 2026: the shop's server function (supabase/functions/shop/index.ts) and the Stripe messenger, run for real against a pretend
   database, storage and Stripe. The pretend database keeps the rules of supabase/tx/shop_20261231.sql; those rules themselves run on a
   real Postgres in tools/sqltest/shop.mjs. */
const vm = require('node:vm'), C = require('../store/shop-core.js');
const json = (b, s) => new Response(JSON.stringify(b), { status: s || 200, headers: { 'Content-Type': 'application/json' } });
const id = n => String(n).padStart(8, '0') + '-0000-4000-8000-000000000000';
const U = { boss: id(1), lena: id(2), tom: id(3), ana: id(4), guest: id(5), sam: id(6), miriam: id(7) }, NAMES = { boss: 'Boss', lena: 'Lena', tom: 'Tom', ana: 'Ana', sam: 'Sam', miriam: 'Miriam' };
function world(o) {
  const st = Object.assign({ files: [{ kind: 'pdf', path: 'muse-diary/pdf-' + id(9) + '.pdf', name: 'System.pdf' }, { kind: 'prompt', path: 'muse-diary/prompt-' + id(9) + '.txt', name: 'Start.txt' }], sellers: {}, sales: [], payouts: [], waivers: {}, sessions: {}, subs: [], credits: [], asked: [], stripeDown: false, now: () => new Date() }, o || {});
  const sum = (a, f) => a.reduce((n, x) => n + f(x), 0), live = u => st.sales.filter(x => x.seller === u && !x.refunded), mon = d => new Date(d).toISOString().slice(0, 7);
  const sold = u => ((st.sellers[u] || {}).start || 0) + live(u).length, month = u => live(u).filter(x => mon(x.at) === mon(st.now())).length;
  const make = u => st.sellers[u] || (st.sellers[u] = { uid: u, code: ('c0de' + u.slice(4, 8)).toLowerCase(), start: 0 });
  const row = x => ({ at: x.at, cents: x.amount, rate: x.rate, commission: x.commission, refunded: !!x.refunded });
  const sums = u => ({ start: (st.sellers[u] || {}).start || 0, sold: sold(u), rate: C.rate(sold(u)), month: month(u), waived: month(u) >= 2, credit: st.waivers[u + mon(st.now())] || null, earned: sum(live(u), x => x.commission), paid: sum(st.payouts.filter(p => p.seller === u), p => p.cents) });
  const owned = u => st.sales.some(x => x.buyer === u && !x.refunded);
  const RPC = {
    shop_owned: a => owned(a.p_uid),
    shop_sale_apply: a => { let x = st.sales.find(y => y.id === a.p_session), n = false; if (!x) { n = true; const s = a.p_seller && a.p_seller !== a.p_buyer && st.sellers[a.p_seller] ? a.p_seller : null, r = s ? C.rate(sold(s)) : 0; x = { id: a.p_session, buyer: a.p_buyer, seller: s, amount: a.p_amount, rate: r, commission: Math.round(a.p_amount * r / 100), intent: a.p_intent, at: st.now().toISOString() }; st.sales.push(x); } return { new: n, buyer: x.buyer, seller: x.seller, month: x.seller ? month(x.seller) : 0 }; },
    shop_sale_undo: a => { const x = st.sales.find(y => !y.refunded && (y.id === a.p_key || y.intent === a.p_key)); if (x) x.refunded = 1; return !!x; },
    shop_me: a => { if (a.p_make || owned(a.p_uid)) make(a.p_uid); return Object.assign(sums(a.p_uid), { code: (st.sellers[a.p_uid] || {}).code || null, owned: owned(a.p_uid), sales: live(a.p_uid).slice(-30).reverse().map(row) }); },
    shop_overview: () => ({ sellers: Object.keys(st.sellers).map(u => Object.assign(sums(u), { uid: u, code: st.sellers[u].code, name: NAMES[Object.keys(U).find(k => U[k] === u)] || '', sales: st.sales.filter(x => x.seller === u).slice(-50).reverse().map(x => Object.assign({ id: x.id }, row(x))) })).sort((a, b) => b.sold - a.sold), all: st.sales.filter(x => !x.refunded).length, cents: 0 }),
    shop_start_set: a => { make(a.p_uid).start = a.p_n; return true; },
    shop_payout_add: a => { const s = sums(a.p_uid); if (a.p_cents < 1 || a.p_cents > s.earned - s.paid) return false; st.payouts.push({ seller: a.p_uid, cents: a.p_cents }); return true; },
    shop_waiver_add: a => { const k = a.p_uid + mon(st.now()); if (st.waivers[k]) return false; st.waivers[k] = { cents: a.p_cents, currency: a.p_currency }; return true; }
  };
  const env = { SUPABASE_URL: 'https://sb.test', SUPABASE_ANON_KEY: 'anon', SUPABASE_SERVICE_ROLE_KEY: 'service', STRIPE_SECRET_KEY: 'sk_test', STRIPE_WEBHOOK_SECRET: 'whsec' };
  const tok = i => String((i.headers || {}).Authorization || '').replace('Bearer ', '');
  let shop = null;
  async function net(u, i) {
    u = String(u); i = i || {}; const t = tok(i); st.asked.push(u);
    if (u.includes('api.stripe.com')) {
      if (st.stripeDown) return json({ error: {} }, 500); const f = i.body ? Object.fromEntries(new URLSearchParams(String(i.body))) : null;
      if (u.endsWith('/checkout/sessions')) { const n = 'cs_test_' + String(Object.keys(st.sessions).length + 1).padStart(8, '0'); st.sessions[n] = { id: n, form: f, payment_status: 'unpaid', payment_intent: 'pi_' + n, amount_total: +f['line_items[0][price_data][unit_amount]'], currency: f['line_items[0][price_data][currency]'], mode: 'payment', metadata: Object.fromEntries(Object.keys(f).filter(k => /^metadata\[/.test(k)).map(k => [k.slice(9, -1), f[k]])) }; return json({ id: n, url: 'https://checkout.stripe.test/' + n }); }
      const m = /checkout\/sessions\/(cs_\w+)$/.exec(u); if (m) return st.sessions[m[1]] ? json(st.sessions[m[1]]) : json({ error: {} }, 404);
      if (u.includes('/subscriptions')) return json({ data: st.subs.filter(s => !u.includes('/search') || decodeURIComponent(u).includes(s.metadata.uid)), has_more: false });
      const c = /customers\/(cus_\w+)\/balance_transactions$/.exec(u); if (c) { const k = i.headers['Idempotency-Key']; if (!st.credits.some(x => x.k === k)) st.credits.push(Object.assign({ k, customer: c[1] }, f)); return json({ id: 'cbtxn_1' }); }
      return json({}, 404);
    }
    if (u.endsWith('/functions/v1/shop')) return shop(new Request(u, i));
    if (u.endsWith('/auth/v1/user')) { const k = Object.keys(U).find(x => x === t); return k ? json({ id: U[k], email: k + '@example.invalid', is_anonymous: k === 'guest' }) : json({}, 401); }
    if (u.endsWith('/rpc/is_app_owner')) return json(t === 'boss');
    if (t !== 'service') return json({}, 401);
    if (u.includes('/auth/v1/admin/users')) return json({ users: Object.keys(U).map(k => ({ id: U[k], email: k + '@example.invalid', is_anonymous: k === 'guest' })) });
    const r = /\/rpc\/(\w+)$/.exec(u); if (r) return RPC[r[1]] ? json(RPC[r[1]](JSON.parse(i.body))) : json({}, 404);
    if (u.includes('/shop_products?')) return json([{ price_cents: 4900, currency: 'usd' }]);
    if (u.includes('/shop_files')) { if (i.method === 'POST') { const f = JSON.parse(i.body); st.files = st.files.filter(x => x.kind !== f.kind).concat([{ kind: f.kind, path: f.path, name: f.name }]); return new Response(null, { status: 201 }); } return json(st.files); }
    if (u.includes('/shop_sellers?')) { const c = /code=eq\.(\w+)/.exec(u)[1]; return json(Object.values(st.sellers).filter(s => s.code === c).map(s => ({ uid: s.uid }))); }
    if (u.includes('/profiles?')) return json(Object.keys(NAMES).map(k => ({ id: U[k], name: NAMES[k] })));
    if (u.includes('/object/upload/sign/shop/')) return json({ url: '/object/upload/sign/shop/x?token=1' });
    const g = /\/object\/sign\/shop\/(.+)$/.exec(u); if (g) return json({ signedURL: '/object/sign/shop/' + g[1] + '?token=1' });
    return json({}, 404);
  }
  function load(file) { let h = null; const ctx = vm.createContext({ Deno: { env: { get: k => env[k] }, serve: f => { h = f; } }, fetch: net, Response, Request, Headers, URLSearchParams, URL, TextEncoder, TextDecoder, Intl, crypto: globalThis.crypto, console: { error() { }, log() { } } });
    vm.runInContext(require('./lib-edge-source.cjs').edgeSource(file), ctx); return h; }
  shop = load('supabase/functions/shop/index.ts');
  const call = async (who, body) => { const r = await shop(new Request('https://sb.test/functions/v1/shop', { method: 'POST', headers: who ? { Authorization: 'Bearer ' + who } : {}, body: JSON.stringify(body) })); return { status: r.status, body: await r.json() }; };
  /* a whole purchase: checkout, paid at Stripe, back on the page */
  const buys = async (who, ref) => { const r = await call(who, { action: 'buy', ref, agree: true, lang: 'de' }); const s = r.body.url.split('/').pop(); st.sessions[s].payment_status = 'paid'; await call(null, { action: 'paid', session: s }); return s; };
  return { st, U, call, buys, load, handler: r => shop(r), env };
}
module.exports = { world, U };
