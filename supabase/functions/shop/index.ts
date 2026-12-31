// shop (31 Dec 2026, Emmanuel: "the app itself becomes the shop, the affiliate system and the payout tracker"). Deploy WITHOUT the JWT
// check (it checks the person itself). Needs STRIPE_SECRET_KEY. Tables and rules: supabase/tx/shop_20261231.sql.
//   {action:"page"}                          everyone: the price, whether it can be bought (both files are there), the owner's film.
//   {action:"buy", ref, agree, lang}         a real account: a Stripe checkout. ref = the seller's code from the link. agree = "send it now"
//                                            was ticked; without it nothing is sold. Bought already: {owned: true}.
//   {action:"paid", session}                 everyone (the page after paying, and stripe-webhook): Stripe is asked whether this checkout is
//                                            paid; only then the sale is written down, once. So nothing in the request has to be trusted.
//   {action:"mine", link}                    a real account (link = true: make me a link): owned?, the files (addresses good for 10 minutes), the seller's own numbers.
//   owner only: sellers, people {q}, start {uid, n}, payout {uid, cents}, undo {id}, upload {kind, name}, uploaded {kind, path, name}.
// Two sales in a month: that month's membership fee is given back as a credit on the seller's Stripe customer, so the next payment is
// smaller by exactly the fee. Once a month (public.shop_waivers and Stripe's own idempotency key).
const URL0 = Deno.env.get("SUPABASE_URL")!, ANON = Deno.env.get("SUPABASE_ANON_KEY")!, SRK = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const SA = { apikey: SRK, Authorization: "Bearer " + SRK, "Content-Type": "application/json" };
const PRODUCT = "muse-diary", NAME = "Mach Videos wie meine", STORE = "https://lowispike.com/store/";
const KINDS = ["pdf", "prompt", "video"], ID = /^[0-9a-f-]{36}$/i, CS = /^cs_[A-Za-z0-9_]{8,200}$/;
const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type", "Access-Control-Allow-Methods": "POST, OPTIONS" };   /* bearer token only, no cookies */
const out = (s: number, b: unknown) => new Response(JSON.stringify(b), { status: s, headers: { ...CORS, "Content-Type": "application/json" } });
async function stripe(path: string, form?: Record<string, string>, once?: string) {
  const h: Record<string, string> = { Authorization: "Bearer " + (Deno.env.get("STRIPE_SECRET_KEY") || "") }; if (form) h["Content-Type"] = "application/x-www-form-urlencoded"; if (once) h["Idempotency-Key"] = once;
  const r = await fetch("https://api.stripe.com/v1/" + path, form ? { method: "POST", headers: h, body: new URLSearchParams(form) } : { headers: h });
  return await r.json();
}
async function sql(fn: string, args: Record<string, unknown> = {}): Promise<any> {
  const r = await fetch(URL0 + "/rest/v1/rpc/" + fn, { method: "POST", headers: SA, body: JSON.stringify(args) }); if (!r.ok) throw new Error("db " + fn + " " + r.status); return await r.json();
}
async function rows(path: string): Promise<any[]> { const r = await fetch(URL0 + "/rest/v1/" + path, { headers: SA }); if (!r.ok) throw new Error("db " + r.status); const j = await r.json(); return Array.isArray(j) ? j : []; }
const files = () => rows("shop_files?product=eq." + PRODUCT + "&select=kind,path,name");
/* an address that opens this one private file for a while; save = the phone keeps it under its name */
async function address(f: { path: string; name: string }, seconds: number, save: boolean): Promise<string> {
  const r = await fetch(URL0 + "/storage/v1/object/sign/shop/" + f.path, { method: "POST", headers: SA, body: JSON.stringify({ expiresIn: seconds }) }); if (!r.ok) return "";
  const j = await r.json(), u = String(j.signedURL || j.signedUrl || ""); return u ? URL0 + "/storage/v1" + (u.startsWith("/") ? u : "/" + u) + (save ? "&download=" + encodeURIComponent(f.name || "download") : "") : "";
}
/* the running membership of one person (found as in the function member); null = Stripe did not answer */
async function membership(uid: string): Promise<any | null | undefined> {
  const mine = (d: any) => (Array.isArray(d) ? d : []).find((x: any) => x?.metadata?.uid === uid && ["active", "trialing", "past_due"].includes(String(x.status)));
  const s = await stripe("subscriptions/search?limit=100&query=" + encodeURIComponent("metadata['uid']:'" + uid + "'")), hit = mine(s?.data); if (hit) return hit;
  const pages = Array.isArray(s?.data) ? 1 : 30; let after = "";
  for (let p = 0; p < pages; p++) {
    const l = await stripe("subscriptions?limit=100" + (after ? "&starting_after=" + encodeURIComponent(after) : "")); if (!Array.isArray(l?.data)) return null;
    const m = mine(l.data); if (m) return m; if (!l.has_more || !l.data.length) break; after = l.data[l.data.length - 1].id;
  }
  return undefined;
}
async function waive(uid: string): Promise<void> {
  const m = await membership(uid); if (!m) return;   /* no membership: nothing to give back; asked again when they open their numbers */
  const p = m.items?.data?.[0]?.price, cents = Number(p?.unit_amount) || 0, cus = typeof m.customer === "string" ? m.customer : m.customer?.id; if (!cents || !cus) return;
  const month = new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Berlin", year: "numeric", month: "2-digit" }).format(new Date());
  const t = await stripe("customers/" + cus + "/balance_transactions", { amount: String(-cents), currency: String(p.currency), description: "LOWiSPIKE: 2 sales in " + month + ", fee waived" }, "lowi-fee-" + uid + "-" + month);
  if (t?.id) await sql("shop_waiver_add", { p_uid: uid, p_cents: cents, p_currency: String(p.currency) });
}
const clean = (s: unknown) => String(s || "").normalize("NFKD").replace(/[^\w.\- ]+/g, "").trim().slice(0, 80);
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return out(405, { error: "method" });
  let b: any = {}; try { b = await req.json(); } catch (_e) { return out(400, { error: "bad_request" }); }
  const a = String(b.action || "");
  try {
    if (a === "page") {
      const [p, f] = await Promise.all([rows("shop_products?id=eq." + PRODUCT + "&select=price_cents,currency"), files()]), film = f.find((x) => x.kind === "video");
      return out(200, { cents: p[0]?.price_cents || 0, currency: p[0]?.currency || "usd", ready: !!p[0] && ["pdf", "prompt"].every((k) => f.some((x) => x.kind === k)), video: film ? await address(film, 21600, false) : "" });
    }
    if (a === "paid") {
      const id = String(b.session || ""); if (!CS.test(id)) return out(400, { error: "bad_session" });
      const s = await stripe("checkout/sessions/" + id), m = s?.metadata || {}; if (!s?.id) return out(502, { error: "stripe" });
      if (m.lowi_kind !== "shop" || m.product !== PRODUCT || !ID.test(String(m.uid || ""))) return out(400, { error: "bad_session" });
      if (s.payment_status !== "paid") return out(200, { ok: false, state: "open" });
      const r = await sql("shop_sale_apply", { p_session: s.id, p_product: PRODUCT, p_buyer: m.uid, p_seller: ID.test(String(m.seller || "")) ? m.seller : null, p_amount: Number(s.amount_total) || 0, p_currency: String(s.currency || "usd"), p_intent: typeof s.payment_intent === "string" ? s.payment_intent : s.payment_intent?.id || null });
      if (r?.new && r.seller && r.month >= 2) try { await waive(r.seller); } catch (_e) { /* asked again when the seller opens their numbers */ }
      return out(200, { ok: true });
    }
    const auth = req.headers.get("authorization") || "";
    const u = await fetch(URL0 + "/auth/v1/user", { headers: { apikey: ANON, Authorization: auth } }); if (!u.ok) return out(401, { error: "sign_in" });
    const user = await u.json(); if (!user?.id || user.is_anonymous) return out(401, { error: "sign_in" });
    if (a === "buy") {
      if (b.agree !== true) return out(400, { error: "agree" });
      if (await sql("shop_owned", { p_uid: user.id })) return out(200, { owned: true });
      const [p, f] = await Promise.all([rows("shop_products?id=eq." + PRODUCT + "&select=price_cents,currency"), files()]);
      if (!p[0] || !["pdf", "prompt"].every((k) => f.some((x) => x.kind === k))) return out(409, { error: "not_ready" });   /* nothing is sold that cannot be handed over */
      const code = String(b.ref || "").toLowerCase(), sel = /^[a-z0-9]{8}$/.test(code) ? (await rows("shop_sellers?code=eq." + code + "&select=uid"))[0]?.uid || "" : "";
      const lang = ["de", "es"].includes(b.lang) ? b.lang : "en", md: Record<string, string> = { lowi_kind: "shop", product: PRODUCT, uid: user.id, seller: sel === user.id ? "" : sel, agreed: new Date().toISOString() };
      const form: Record<string, string> = { mode: "payment", locale: lang, success_url: STORE + "?paid={CHECKOUT_SESSION_ID}", cancel_url: STORE + "#kaufen", client_reference_id: user.id,
        "line_items[0][quantity]": "1", "line_items[0][price_data][currency]": p[0].currency, "line_items[0][price_data][unit_amount]": String(p[0].price_cents), "line_items[0][price_data][product_data][name]": NAME };
      for (const k in md) if (md[k]) form["metadata[" + k + "]"] = md[k];
      if (user.email && !/@prep\.lowispike\.com$/.test(user.email)) form.customer_email = user.email;
      const j = await stripe("checkout/sessions", form); if (!j?.url) { console.error("shop checkout refused"); return out(502, { error: "stripe" }); }
      return out(200, { url: j.url });
    }
    const own = await fetch(URL0 + "/rest/v1/rpc/is_app_owner", { method: "POST", headers: { apikey: ANON, Authorization: auth, "Content-Type": "application/json" }, body: "{}" }), owner = own.ok && (await own.json()) === true;
    if (a === "mine") {
      let me = await sql("shop_me", { p_uid: user.id, p_make: b.link === true });
      if (me.waived && !me.credit) { try { await waive(user.id); me = await sql("shop_me", { p_uid: user.id, p_make: b.link === true }); } catch (_e) { /* the numbers still show */ } }
      const f = me.owned || owner ? (await files()).filter((x) => x.kind !== "video") : [];
      const list = await Promise.all(f.map(async (x) => ({ kind: x.kind, name: x.name, url: await address(x, 600, true) })));
      return out(200, { ...me, owner, files: list.filter((x) => x.url) });
    }
    if (!owner) return out(403, { error: "owner_only" });
    if (a === "sellers") return out(200, { ...(await sql("shop_overview")), files: (await files()).map((x) => ({ kind: x.kind, name: x.name })) });
    if (a === "people") {
      const q = String(b.q || "").trim().toLowerCase(); if (q.length < 2) return out(200, { people: [] });
      const r = await fetch(URL0 + "/auth/v1/admin/users?per_page=1000", { headers: SA }), us = r.ok ? ((await r.json()).users || []).filter((x: any) => !x.is_anonymous) : [], pr = await rows("profiles?select=id,name&limit=5000"), N: Record<string, string> = {};
      pr.forEach((x) => { N[x.id] = x.name || ""; });
      return out(200, { people: us.map((x: any) => ({ uid: x.id, name: N[x.id] || "", email: x.email || "" })).filter((x: any) => (x.name + " " + x.email).toLowerCase().includes(q)).slice(0, 12) });
    }
    if (a === "start") { const n = Number(b.n); if (!ID.test(String(b.uid || "")) || !Number.isInteger(n) || n < 0 || n > 100000) return out(400, { error: "bad_number" }); return out(200, { ok: await sql("shop_start_set", { p_uid: b.uid, p_n: n }) }); }
    if (a === "payout") { const c = Number(b.cents); if (!ID.test(String(b.uid || "")) || !Number.isInteger(c) || c < 1) return out(400, { error: "bad_number" }); return out(200, { ok: await sql("shop_payout_add", { p_uid: b.uid, p_cents: c }) }); }
    if (a === "undo") return out(200, { ok: CS.test(String(b.id || "")) ? await sql("shop_sale_undo", { p_key: b.id }) : false });
    if (a === "upload" || a === "uploaded") {
      const kind = String(b.kind || ""), name = clean(b.name); if (!KINDS.includes(kind) || !name) return out(400, { error: "bad_file" });
      if (a === "upload") {
        const path = PRODUCT + "/" + kind + "-" + crypto.randomUUID() + (/\.[A-Za-z0-9]{2,5}$/.exec(name)?.[0] || "").toLowerCase();
        const r = await fetch(URL0 + "/storage/v1/object/upload/sign/shop/" + path, { method: "POST", headers: SA, body: "{}" }), j = r.ok ? await r.json() : null; if (!j?.url) return out(502, { error: "failed" });
        return out(200, { path, url: URL0 + "/storage/v1" + j.url });
      }
      const path = String(b.path || ""); if (!new RegExp("^" + PRODUCT + "/" + kind + "-[0-9a-f-]{36}(\\.[a-z0-9]{2,5})?$").test(path) || !(await address({ path, name }, 60, false))) return out(400, { error: "bad_file" });
      const r = await fetch(URL0 + "/rest/v1/shop_files?on_conflict=product,kind", { method: "POST", headers: { ...SA, Prefer: "resolution=merge-duplicates,return=minimal" }, body: JSON.stringify({ product: PRODUCT, kind, path, name, at: new Date().toISOString() }) });
      return r.ok ? out(200, { ok: true }) : out(502, { error: "failed" });
    }
    return out(400, { error: "bad_action" });
  } catch (e) { console.error("shop", a.replace(/[^a-z]/g, ""), String((e as Error)?.message || "").slice(0, 60)); return out(502, { error: "failed" }); }
});
