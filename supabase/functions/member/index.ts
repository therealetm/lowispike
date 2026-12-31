// member (3 Dec 2026, Emmanuel: "lock these rooms so only members can view them ... become a member ... Stripe subscription").
// One function for the Studio membership. Deploy WITHOUT the JWT check (it checks the person itself). Needs STRIPE_SECRET_KEY.
//   {action:"status"}            signed in: {member, owner, cents, refresh}. Paid members are found in Stripe (active subscription
//                                 with metadata uid) and cached in the person's app_metadata.lowi_member_until (read by RLS).
//   {action:"checkout"}          signed in: a Stripe Checkout page for the monthly membership at the current price.
//   {action:"mine"}              signed in (30 Dec 2026): the person's own running membership from Stripe: {running, cents, currency,
//                                 until, ending}. running false = nothing is being charged.
//   {action:"cancel", on}        signed in (30 Dec 2026): on = true ends it at the end of the paid month (no further payment), on = false
//                                 keeps it after all. Only ever the caller's own; the same answer as "mine", read back from Stripe.
//   {action:"users"}             owner only: everyone with email, name and member state.
//   {action:"grant", uid, on}    owner only: let someone in for free (app_metadata.lowi_member_grant), or take it back.
//   {action:"price", euros}      owner only: new monthly price; new checkouts use it at once (Stripe product default price).
//   changed 20 Dec 2026 (Emmanuel: "only used by members who pay (let me set the price)"): {action:"price", amount, currency}, currency
//                                 eur | usd | gbp | chf (default eur; "euros" still works for older pages). Stripe makes a monthly
//                                 price for exactly that amount and currency, it becomes the product's default, and the row
//                                 public.studio_settings 'main' keeps cents, currency and that Stripe price (studio_price_set,
//                                 supabase/tx/studio_price_20261220.sql). Answers {ok, cents, currency, saved}; saved = false while
//                                 that SQL is not live yet (Stripe's default price still holds the new price then).
//   status and checkout read that row first: status answers {cents, currency} from it (the paywall shows that), checkout charges
//   its Stripe price, so the price shown is the price charged. No row yet (or the SQL not live): Stripe's default price, as before.
//   {action:"list", amount}      owner only (30 Dec 2026): the list price shown struck through; display only, never charged.
//   {action:"examples"}          signed in (30 Dec 2026): the owner's finished remakes beside the videos they copy, for the pay page.
//   {action:"lock", open}        owner only (8 Dec 2026, "give me the power ... the button that locks it in the payment, or turn it
//                                 off"): open = true switches the payment lock off, everyone with a real account uses the Studio
//                                 free; open = false locks it again. The database checks the owner itself (studio_open_set,
//                                 supabase/tx/studio_lock_20261208.sql) and every membership check reads the switch.
// status also answers {open, anon}: open = the lock is off; anon = a guest session (no account yet), which is never a member and
// cannot buy: the page asks them to sign in or register first, so a paid membership always belongs to a real account.
const URL0 = Deno.env.get("SUPABASE_URL")!, ANON = Deno.env.get("SUPABASE_ANON_KEY")!, SRK = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const SA = { apikey: SRK, Authorization: "Bearer " + SRK, "Content-Type": "application/json" };
function cors(_req: Request): Record<string, string> { return { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type", "Access-Control-Allow-Methods": "POST, OPTIONS" }; }   /* bearer token only, no cookies */
const out = (req: Request, s: number, b: unknown) => new Response(JSON.stringify(b), { status: s, headers: { ...cors(req), "Content-Type": "application/json" } });
async function stripe(path: string, form?: Record<string, string>) {
  const k = Deno.env.get("STRIPE_SECRET_KEY") || "";
  const r = await fetch("https://api.stripe.com/v1/" + path, form ? { method: "POST", headers: { Authorization: "Bearer " + k, "Content-Type": "application/x-www-form-urlencoded" }, body: new URLSearchParams(form) } : { headers: { Authorization: "Bearer " + k } });
  return await r.json();
}
async function product() {
  const l = await stripe("products?active=true&limit=100&expand[]=data.default_price");
  const p = (l.data || []).find((x: any) => x.metadata && x.metadata.lowi_kind === "member");
  if (p) return p;
  return await stripe("products?expand[]=default_price", { name: "LOWiSPIKE Creator Membership", "metadata[lowi_kind]": "member",
    "default_price_data[currency]": "eur", "default_price_data[unit_amount]": "9900", "default_price_data[recurring][interval]": "month" });
}
/* the person's active subscription. Stripe's search finds it by the id put on it at checkout, however many subscribers there are
   (the list this replaced only ever saw 100 of them). Search runs about a minute behind a new payment and is not offered in
   every country, so when it finds nothing the list is read too: its newest 100 when search works (a fresh payment is among
   them), every page when it does not. */
async function subscription(uid: string) {
  if (!/^[0-9a-f-]{36}$/i.test(uid)) return null;
  const s = await stripe("subscriptions/search?limit=1&query=" + encodeURIComponent("status:'active' AND metadata['uid']:'" + uid + "'"));
  if (Array.isArray(s?.data) && s.data[0]) return s.data[0];
  const pages = Array.isArray(s?.data) ? 1 : 30; let after = "";
  for (let page = 0; page < pages; page++) {
    const l = await stripe("subscriptions?status=active&limit=100" + (after ? "&starting_after=" + encodeURIComponent(after) : ""));
    const d = Array.isArray(l?.data) ? l.data : [], mine = d.find((x: any) => x.metadata && x.metadata.uid === uid);
    if (mine) return mine;
    if (!l?.has_more || !d.length) break;
    after = d[d.length - 1].id;
  }
  return null;
}
/* 30 Dec 2026: everything of this person that can still take money (also when the last payment failed); null = Stripe did not answer.
   Stripe's list leaves ended ones out by itself. */
const LIVE = ["active", "trialing", "past_due", "unpaid"];
async function running(uid: string): Promise<any[] | null> {
  if (!/^[0-9a-f-]{36}$/i.test(uid)) return [];
  const mine = (d: any) => (Array.isArray(d) ? d : []).filter((x: any) => x?.metadata?.uid === uid && LIVE.includes(String(x.status)));
  try {
    const s = await stripe("subscriptions/search?limit=100&query=" + encodeURIComponent("metadata['uid']:'" + uid + "'")), hit = mine(s?.data);
    if (hit.length) return hit;
    const pages = Array.isArray(s?.data) ? 1 : 30; let after = "";
    for (let page = 0; page < pages; page++) {
      const l = await stripe("subscriptions?limit=100" + (after ? "&starting_after=" + encodeURIComponent(after) : "")); if (!Array.isArray(l?.data)) return null;
      const m = mine(l.data); if (m.length) return m;
      if (!l.has_more || !l.data.length) break;
      after = l.data[l.data.length - 1].id;
    }
    return [];
  } catch (_e) { return null; }
}
/* what the person reads about it. The same shape after "cancel", so the page always shows what Stripe says, never what was hoped for. */
function card(subs: any[]) {
  if (!subs.length) return { running: false, cents: 0, currency: "eur", until: "", ending: false };
  const it = (x: any) => x.items?.data?.[0] || {}, end = (x: any) => Number(x.cancel_at || x.current_period_end || it(x).current_period_end || 0);
  const pr = it(subs[0]).price || subs[0].plan || {}, u = Math.max(...subs.map(end));
  return { running: true, cents: subs.reduce((n: number, x: any) => n + (Number(it(x).price?.unit_amount) || 0), 0), currency: String(pr.currency || "eur"), until: u ? new Date(u * 1000).toISOString() : "", ending: subs.every((x: any) => x.cancel_at_period_end === true || !!x.cancel_at) };
}
const CURS = ["eur", "usd", "gbp", "chf"];
/* the owner's price, read with the service role: {cents, currency, stripe_price} or null (no price set, or the SQL not live yet) */
async function setting(): Promise<{ cents: number; currency: string; stripe_price: string; list: number } | null> {
  try {
    const r = await fetch(URL0 + "/rest/v1/studio_settings?id=eq.main&select=price_cents,currency,stripe_price,list_cents", { headers: SA }); if (!r.ok) return null;
    const j = await r.json(), x = Array.isArray(j) ? j[0] : null;
    if (!x || !(Number(x.price_cents) >= 100) || !CURS.includes(String(x.currency)) || !/^price_[A-Za-z0-9]{6,64}$/.test(String(x.stripe_price || ""))) return null;
    /* 30 Dec 2026 (night): the list price over the member price (display only, struck through on the pay page) */
    return { cents: Number(x.price_cents), currency: String(x.currency), stripe_price: String(x.stripe_price), list: Number(x.list_cents) >= 100 ? Number(x.list_cents) : 0 };
  } catch (_e) { return null; }
}
async function rpc(auth: string, fn: string, args: Record<string, unknown> = {}) {
  try { const r = await fetch(URL0 + "/rest/v1/rpc/" + fn, { method: "POST", headers: { apikey: ANON, Authorization: auth, "Content-Type": "application/json" }, body: JSON.stringify(args) }); return r.ok ? await r.json() : null; } catch (_e) { return null; }
}
async function setMeta(uid: string, meta: Record<string, unknown>) {
  const r = await fetch(URL0 + "/auth/v1/admin/users/" + uid, { method: "PUT", headers: SA, body: JSON.stringify({ app_metadata: meta }) });
  return r.ok;
}
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors(req) });
  if (req.method !== "POST") return out(req, 405, { error: "method" });
  let b: any = {}; try { b = await req.json(); } catch (_e) { return out(req, 400, { error: "bad_request" }); }
  const auth = req.headers.get("authorization") || "";
  const u = await fetch(URL0 + "/auth/v1/user", { headers: { apikey: ANON, Authorization: auth } }); if (!u.ok) return out(req, 401, { error: "sign_in" });
  const user = await u.json(); if (!user?.id) return out(req, 401, { error: "sign_in" });
  const owner = (await rpc(auth, "is_app_owner")) === true, am = user.app_metadata || {}, a = String(b.action || "");
  const anon = user.is_anonymous === true;
  if (a === "lock") {   /* before Stripe: the switch must work even when Stripe does not answer */
    if (!owner) return out(req, 403, { error: "owner_only" });
    const r = await rpc(auth, "studio_open_set", { p_open: b.open === true }); if (typeof r !== "boolean") return out(req, 502, { error: "failed" });
    return out(req, 200, { ok: true, open: r });
  }
  if (a === "examples") {   /* 30 Dec 2026 (night): the pay page's pairs, before Stripe: the owner's finished remakes with the swipe video they copy. Real pairs only: source link AND finished video. */
    try {
      const ar = await fetch(URL0 + "/rest/v1/app_admins?select=user_id", { headers: SA }); const aj = ar.ok ? await ar.json() : [];
      const ids = (Array.isArray(aj) ? aj : []).map((x: any) => String(x.user_id || "")).filter((x: string) => /^[0-9a-f-]{36}$/i.test(x));
      if (!ids.length) return out(req, 200, { ok: true, pairs: [] });
      const jr = await fetch(URL0 + "/rest/v1/studio_assistant_jobs?uid=in.(" + ids.join(",") + ")&state=eq.official_ready&select=id,kind,payload,reports,files&order=created_at.desc&limit=24", { headers: SA });
      const jobs = jr.ok ? await jr.json() : [];
      const pairs: any[] = [];
      for (const j of Array.isArray(jobs) ? jobs : []) {
        const p = j.payload || {}, reps = j.reports || {}, sid = String((reps.official || {}).script || (reps.preview || {}).script || "");
        const src = (Array.isArray(p.scripts) ? p.scripts : []).find((x: any) => String(x.id) === sid);
        const file = (Array.isArray(j.files) ? j.files : []).find((f: any) => String(f.path || "").endsWith("/official.mp4"));
        if (!src || !file || !/^https:\/\//.test(String(src.link || ""))) continue;
        pairs.push({ kind: String(j.kind || ""), creator: String(src.creator || ""), handle: String(src.handle || ""), link: String(src.link), views: Number(src.views) || 0, hook: String(src.hook || ""), path: String(file.path) });
        if (pairs.length >= 6) break;
      }
      if (!pairs.length) return out(req, 200, { ok: true, pairs: [] });
      const sr = await fetch(URL0 + "/storage/v1/object/sign/studio-assistant", { method: "POST", headers: SA, body: JSON.stringify({ expiresIn: 3600, paths: pairs.map((x) => x.path) }) });
      const sj = sr.ok ? await sr.json() : [], at: Record<string, string> = {};
      for (const x of Array.isArray(sj) ? sj : []) { const rel = String(x?.signedURL || ""); if (rel && !x.error) at[String(x.path || "")] = URL0 + "/storage/v1" + (rel.startsWith("/") ? rel : "/" + rel); }
      return out(req, 200, { ok: true, pairs: pairs.filter((x) => at[x.path]).map((x) => ({ kind: x.kind, creator: x.creator, handle: x.handle, link: x.link, views: x.views, hook: x.hook, url: at[x.path] })) });
    } catch (_e) { return out(req, 200, { ok: true, pairs: [] }); }
  }
  if (a === "mine" || a === "cancel") {   /* before the product and the price: ending it must work whatever else is not there */
    if (anon) return out(req, 401, { error: "sign_in" });
    const subs = await running(user.id); if (!subs) return out(req, 502, { error: "stripe" });
    if (a === "mine") return out(req, 200, card(subs));
    const now: any[] = [];
    for (const x of subs) {
      let r: any = null; try { r = await stripe("subscriptions/" + x.id, { cancel_at_period_end: b.on === false ? "false" : "true" }); } catch (_e) { /* told below */ }
      if (!r?.id || r.cancel_at_period_end !== (b.on !== false)) { console.error("cancel", String(r?.error?.code || r?.error?.type || "no answer")); return out(req, 502, { error: "stripe" }); }
      now.push(r);
    }
    return out(req, 200, card(now));
  }
  const paid = !anon && !!am.lowi_member_until;   /* has paid before: only they get the row "Your membership" */
  const open = (await rpc(auth, "studio_open")) === true;
  const known = owner || am.lowi_member_grant === true || Date.parse(am.lowi_member_until || "") > Date.now();
  /* in already (a member, or the lock is off and this is a real account): no need to ask Stripe, and Stripe being slow or down
     never keeps a member out. Only the gate (the price) and the owner's panel need Stripe. */
  if (a === "status" && !owner && (known || (open && !anon))) return out(req, 200, { member: true, owner: false, cents: 0, refresh: false, open, anon, paid });
  const p = await product(); if (!p?.id) { if (a === "status" && owner) return out(req, 200, { member: true, owner, cents: 0, refresh: false, open, anon }); return out(req, 502, { error: "stripe" }); }
  const set = await setting();
  const cents = set ? set.cents : Number(p.default_price?.unit_amount) || 0, currency = set ? set.currency : CURS.includes(String(p.default_price?.currency)) ? String(p.default_price.currency) : "eur", list = set ? set.list : 0;
  if (a === "status") {
    let member = known, refresh = false;
    if (!member && !anon) {
      const mine = await subscription(user.id);
      const end = mine ? Number(mine.current_period_end || mine.items?.data?.[0]?.current_period_end || 0) : 0;
      if (mine) { member = true; refresh = await setMeta(user.id, { lowi_member_until: new Date(((end || Date.now() / 1000 + 2678400) + 86400) * 1000).toISOString() }); }
    }
    return out(req, 200, { member, owner, cents, currency, list, refresh, open, anon, paid: paid || (member && !known) });
  }
  if (a === "checkout") {
    if (anon) return out(req, 401, { error: "sign_in" });   /* a guest session cannot hold a membership: register first */
    const has = await running(user.id); if (!has) return out(req, 502, { error: "stripe" }); if (has.length) return out(req, 409, { error: "already" });   /* 31 Dec 2026: never two payments for one person */
    const back = "https://lowispike.com/studio/";
    const f: Record<string, string> = { mode: "subscription", success_url: back + "#member-ok", cancel_url: back, client_reference_id: user.id, "line_items[0][price]": set ? set.stripe_price : p.default_price.id,
      "line_items[0][quantity]": "1", "metadata[uid]": user.id, "metadata[lowi_kind]": "member", "subscription_data[metadata][uid]": user.id, "subscription_data[metadata][lowi_kind]": "member" };
    if (user.email) f.customer_email = user.email;
    const j = await stripe("checkout/sessions", f); if (!j.url) { console.error("checkout", JSON.stringify(j).slice(0, 300)); return out(req, 502, { error: "stripe" }); }
    return out(req, 200, { url: j.url });
  }
  if (!owner) return out(req, 403, { error: "owner_only" });
  if (a === "users") {
    const r = await fetch(URL0 + "/auth/v1/admin/users?per_page=1000", { headers: SA }); const j = await r.json();
    /* 3 Dec 2026 (Emmanuel: the numbers mean nothing): the app profile's name and picture, as people know each other in the app */
    const pr = await fetch(URL0 + "/rest/v1/profiles?select=id,name,avatar&limit=5000", { headers: SA }); const pj = pr.ok ? await pr.json() : []; const P: Record<string, any> = {};
    (Array.isArray(pj) ? pj : []).forEach((x: any) => { P[x.id] = x; });
    return out(req, 200, { users: (j.users || []).filter((x: any) => !x.is_anonymous || P[x.id]?.name || x.app_metadata?.lowi_member_grant === true).map((x: any) => ({ id: x.id, email: x.email || "", name: P[x.id]?.name || x.user_metadata?.name || x.user_metadata?.full_name || "", avatar: /^https:\/\//.test(String(P[x.id]?.avatar || "")) ? String(P[x.id].avatar).slice(0, 600) : "", grant: x.app_metadata?.lowi_member_grant === true, paid: Date.parse(x.app_metadata?.lowi_member_until || "") > Date.now() })) });
  }
  if (a === "grant") { const id = String(b.uid || ""); if (!/^[0-9a-f-]{36}$/i.test(id)) return out(req, 400, { error: "bad_uid" }); return out(req, 200, { ok: await setMeta(id, { lowi_member_grant: b.on === true }) }); }
  if (a === "list") {   /* 30 Dec 2026 (night): the list price is display only; no Stripe price is made for it */
    const c = b.clear === true ? null : Math.round(Number(b.amount) * 100); if (c !== null && !(c >= 100 && c <= 100000)) return out(req, 400, { error: "bad_price" });
    const saved = await rpc(auth, "studio_list_set", { p_list: c });
    return out(req, 200, { ok: !!(saved && saved.ok), list: c || 0 });
  }
  if (a === "price") {
    const c = Math.round(Number(b.amount != null ? b.amount : b.euros) * 100); if (!(c >= 100 && c <= 100000)) return out(req, 400, { error: "bad_price" });
    const cur = b.currency == null ? "eur" : String(b.currency).toLowerCase(); if (!CURS.includes(cur)) return out(req, 400, { error: "bad_currency" });
    const np = await stripe("prices", { product: p.id, currency: cur, unit_amount: String(c), "recurring[interval]": "month" }); if (!np.id) return out(req, 502, { error: "stripe" });
    const up = await stripe("products/" + p.id, { default_price: np.id }); if (!up.id) return out(req, 502, { error: "stripe" });
    const saved = await rpc(auth, "studio_price_set", { p_cents: c, p_currency: cur, p_stripe_price: np.id });
    return out(req, 200, { ok: true, cents: c, currency: cur, saved: !!(saved && saved.cents === c) });
  }
  return out(req, 400, { error: "bad_action" });
});
