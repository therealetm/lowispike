// member (3 Dec 2026, Emmanuel: "lock these rooms so only members can view them ... become a member ... Stripe subscription").
// One function for the Studio membership. Deploy WITHOUT the JWT check (it checks the person itself). Needs STRIPE_SECRET_KEY.
//   {action:"status"}            signed in: {member, owner, cents, refresh}. Paid members are found in Stripe (active subscription
//                                 with metadata uid) and cached in the person's app_metadata.lowi_member_until (read by RLS).
//   {action:"checkout"}          signed in: a Stripe Checkout page for the monthly membership at the current price.
//   {action:"users"}             owner only: everyone with email, name and member state.
//   {action:"grant", uid, on}    owner only: let someone in for free (app_metadata.lowi_member_grant), or take it back.
//   {action:"price", euros}      owner only: new monthly price; new checkouts use it at once (Stripe product default price).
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
  const o = await fetch(URL0 + "/rest/v1/rpc/is_app_owner", { method: "POST", headers: { apikey: ANON, Authorization: auth, "Content-Type": "application/json" }, body: "{}" });
  const owner = o.ok && (await o.json()) === true, am = user.app_metadata || {}, a = String(b.action || "");
  const p = await product(); if (!p?.id) return out(req, 502, { error: "stripe" });
  const cents = Number(p.default_price?.unit_amount) || 0;
  if (a === "status") {
    let member = owner || am.lowi_member_grant === true || Date.parse(am.lowi_member_until || "") > Date.now(), refresh = false;
    if (!member) {
      const s = await stripe("subscriptions?status=active&limit=100");
      const mine = (s.data || []).find((x: any) => x.metadata && x.metadata.uid === user.id);
      const end = mine ? Number(mine.current_period_end || mine.items?.data?.[0]?.current_period_end || 0) : 0;
      if (mine) { member = true; refresh = await setMeta(user.id, { lowi_member_until: new Date(((end || Date.now() / 1000 + 2678400) + 86400) * 1000).toISOString() }); }
    }
    return out(req, 200, { member, owner, cents, refresh });
  }
  if (a === "checkout") {
    const back = "https://lowispike.com/studio/";
    const f: Record<string, string> = { mode: "subscription", success_url: back + "#member-ok", cancel_url: back, client_reference_id: user.id, "line_items[0][price]": p.default_price.id,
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
  if (a === "price") {
    const c = Math.round(Number(b.euros) * 100); if (!(c >= 100 && c <= 100000)) return out(req, 400, { error: "bad_price" });
    const np = await stripe("prices", { product: p.id, currency: "eur", unit_amount: String(c), "recurring[interval]": "month" }); if (!np.id) return out(req, 502, { error: "stripe" });
    const up = await stripe("products/" + p.id, { default_price: np.id }); if (!up.id) return out(req, 502, { error: "stripe" });
    return out(req, 200, { ok: true, cents: c });
  }
  return out(req, 400, { error: "bad_action" });
});
