// school (20 Dec 2026, Emmanuel: "your own video school ... you buy it once and you own the keys forever to everything").
// One function for the Creator School. Deploy WITHOUT the JWT check (it checks the person itself). Tables and rules:
// supabase/tx/school_20261220.sql. The checkout needs STRIPE_SECRET_KEY (the same key the Studio membership and the AI credits
// use); stripe-webhook gives the keys when Stripe says the session is paid, and "confirm" does the same when the person comes back.
//   changed 30 Dec 2026: the School is part of the Creator Studio's monthly subscription, see lessonsFor(). Nothing is sold here any more:
//   the app no longer calls checkout, confirm, settings, give and people; they stay for keys given or paid earlier.
//   {action:"home"}                 everyone, signed in or not: {member, owner, signed, selling: false, lessons}.
//                                    Every lesson carries id, module, title, secs and open. The text, the video link and the steps
//                                    are only in the first lesson (free for everyone) and, for people with the keys and the owner,
//                                    in all of them. A locked lesson never leaves the server.
//   {action:"checkout"}             a real account without the keys, while the owner has the sale open: a Stripe Checkout page,
//                                    one payment (no subscription) at the price in school_settings.
//   {action:"confirm", cs}          back from Stripe: the session is read from Stripe; paid, for the School and for this person
//                                    -> the keys (the same database call the webhook makes, once per session).
//   owner only (the database's is_app_owner() with the caller's own token):
//   {action:"save", lesson}         add a lesson (no id) or change one. {action:"del", id}. {action:"order", ids}.
//   {action:"settings", cents, currency, later, selling}   the price, what it costs later (0 = not shown) and sale open/closed.
//   {action:"give", uid, on}        give someone the keys free, or take a gift back (a paid key is never taken away).
//   {action:"people"}               who holds keys: [{id, how}].
const URL0 = Deno.env.get("SUPABASE_URL")!, ANON = Deno.env.get("SUPABASE_ANON_KEY")!, SRK = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const SA = { apikey: SRK, Authorization: "Bearer " + SRK, "Content-Type": "application/json" };
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i, CUR = ["eur", "usd", "gbp", "chf"];
function cors(_req: Request): Record<string, string> { return { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type", "Access-Control-Allow-Methods": "POST, OPTIONS" }; }   /* bearer token only, no cookies */
const out = (req: Request, s: number, b: unknown) => new Response(JSON.stringify(b), { status: s, headers: { ...cors(req), "Content-Type": "application/json" } });
async function stripe(path: string, form?: Record<string, string>) {
  const k = Deno.env.get("STRIPE_SECRET_KEY") || "";
  const r = await fetch("https://api.stripe.com/v1/" + path, form ? { method: "POST", headers: { Authorization: "Bearer " + k, "Content-Type": "application/x-www-form-urlencoded" }, body: new URLSearchParams(form) } : { headers: { Authorization: "Bearer " + k } });
  return await r.json();
}
async function db(path: string, init?: { method?: string; body?: unknown; prefer?: string }) {
  const h: Record<string, string> = { ...SA }; if (init?.prefer) h.Prefer = init.prefer;
  const r = await fetch(URL0 + "/rest/v1/" + path, { method: init?.method || "GET", headers: h, body: init?.body === undefined ? undefined : JSON.stringify(init.body) });
  let j: any = null; try { j = await r.json(); } catch (_e) { /* no body */ }
  return { ok: r.ok, status: r.status, j };
}
const isOwner = (auth: string) => yes(auth, "is_app_owner");
/* a yes or no question to the database with the caller's own token; no answer is a no */
async function yes(auth: string, fn: string) {
  try { const r = await fetch(URL0 + "/rest/v1/rpc/" + fn, { method: "POST", headers: { apikey: ANON, Authorization: auth, "Content-Type": "application/json" }, body: "{}" }); return r.ok && (await r.json()) === true; } catch (_e) { return false; }
}
// SCHOOLCORE START (plain functions, also run by tests/creator-school-20261220.test.cjs)
function txt(v: any, max: number) { return String(v == null ? "" : v).replace(/\r\n?/g, "\n").trim().slice(0, max); }
/* what the owner typed, made safe to store; null = not a lesson (no title, or a video link that is not https) */
function cleanLesson(l: any) {
  if (!l || typeof l !== "object") return null;
  const title = txt(l.title, 120).replace(/\n+/g, " "); if (!title) return null;
  const video = txt(l.video, 500); if (video && !/^https:\/\/[^\s<>"']+$/.test(video)) return null;
  const secs = Math.max(0, Math.min(86400, Math.round(Number(l.secs) || 0)));
  const steps = (Array.isArray(l.steps) ? l.steps : []).map((s: any) => txt(s, 200).replace(/\n+/g, " ")).filter(Boolean).slice(0, 12);
  return { module: txt(l.module, 80).replace(/\n+/g, " "), title, body: txt(l.body, 4000), video, secs, steps };
}
/* 30 Dec 2026 (the owner: "the only payment that I set up is monthly subscription for the Creator Studio and everything in the Creator
   Studio interface"): the School belongs to the Studio's subscription. While the Studio is free for everyone (public.studio_open)
   every lesson leaves the server whole for everyone, as since 29 Dec; while people pay for the Studio, the first lesson stays free
   and the others leave the server whole only for its members (public.is_studio_member), the owner and people with old School keys. */
function lessonsFor(rows: any[], all: boolean) {
  return (Array.isArray(rows) ? rows : []).map((r: any, i: number) => {
    const l = { id: String(r.id), module: String(r.module || ""), title: String(r.title || ""), secs: Number(r.secs) || 0, free: all || i === 0, open: all || i === 0 };
    return l.open ? { ...l, body: String(r.body || ""), video: String(r.video || ""), steps: Array.isArray(r.steps) ? r.steps.map(String) : [] } : l;
  });
}
/* the price the owner set; null = not a price */
function cleanSettings(b: any) {
  const cents = Math.round(Number(b && b.cents)); if (!(cents >= 100 && cents <= 10000000)) return null;
  const currency = String(b.currency || "").toLowerCase(); if (CUR.indexOf(currency) < 0) return null;
  const l = Math.round(Number(b.later) || 0), later = l > cents && l <= 10000000 ? l : null;
  return { price_cents: cents, currency, later_cents: later, selling: b.selling === true };
}
/* is this Stripe session a paid School checkout of this person? */
function paidFor(s: any, uid: string) {
  return !!s && s.payment_status === "paid" && s.mode === "payment" && !!s.metadata && s.metadata.lowi_kind === "school" && String(s.metadata.uid || "") === uid && !!uid;
}
// SCHOOLCORE END
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors(req) });
  if (req.method !== "POST") return out(req, 405, { error: "method" });
  let b: any = {}; try { b = await req.json(); } catch (_e) { return out(req, 400, { error: "bad_request" }); }
  const auth = req.headers.get("authorization") || "", a = String(b.action || "");
  let user: any = null;
  try { const u = await fetch(URL0 + "/auth/v1/user", { headers: { apikey: ANON, Authorization: auth } }); if (u.ok) { const j = await u.json(); if (j?.id) user = j; } } catch (_e) { /* a visitor */ }
  const real = !!user && user.is_anonymous !== true;
  const owner = real ? await isOwner(auth) : false;
  let has = false;
  if (real && !owner) { const r = await db("school_access?select=user_id&user_id=eq." + user.id); if (!r.ok) return out(req, 503, { error: "not_ready" }); has = Array.isArray(r.j) && r.j.length > 0; }
  const member = owner || has;
  const st = await db("school_settings?select=price_cents,currency,later_cents,selling&id=eq.main"); if (!st.ok) return out(req, 503, { error: "not_ready" });   /* the SQL is not in yet */
  const set = Array.isArray(st.j) && st.j[0] || null, key = !!Deno.env.get("STRIPE_SECRET_KEY");
  const selling = !!set && set.selling === true && key;

  if (a === "home") {
    const r = await db("school_lessons?select=id,module,title,body,video,secs,steps&order=pos.asc,created_at.asc&limit=500"); if (!r.ok) return out(req, 503, { error: "not_ready" });
    const all = member || await yes("Bearer " + ANON, "studio_open") || (real && await yes(auth, "is_studio_member"));
    return out(req, 200, { ok: true, member: all, owner, signed: real, selling: false, lessons: lessonsFor(r.j, all) });
  }
  if (a === "checkout") {
    if (!real) return out(req, 401, { error: "sign_in" });   /* a guest session cannot hold the keys: register first */
    if (member) return out(req, 409, { error: "have" });
    if (!selling) return out(req, 409, { error: "closed" });
    const back = "https://lowispike.com/studio/";
    const f: Record<string, string> = { mode: "payment", success_url: back + "?school_cs={CHECKOUT_SESSION_ID}", cancel_url: back + "#school", client_reference_id: user.id,
      "line_items[0][quantity]": "1", "line_items[0][price_data][currency]": set.currency, "line_items[0][price_data][unit_amount]": String(set.price_cents),
      "line_items[0][price_data][product_data][name]": "LOWiSPIKE Creator School", "metadata[uid]": user.id, "metadata[lowi_kind]": "school",
      "payment_intent_data[metadata][uid]": user.id, "payment_intent_data[metadata][lowi_kind]": "school" };
    if (user.email) f.customer_email = user.email;
    const j = await stripe("checkout/sessions", f); if (!j.url) { console.error("checkout", JSON.stringify(j).slice(0, 300)); return out(req, 502, { error: "stripe" }); }
    return out(req, 200, { ok: true, url: j.url });
  }
  if (a === "confirm") {
    if (!real) return out(req, 401, { error: "sign_in" });
    if (member) return out(req, 200, { ok: true, member: true });
    const cs = String(b.cs || ""); if (!/^cs_[A-Za-z0-9_]{8,200}$/.test(cs) || !key) return out(req, 400, { error: "bad_session" });
    const s = await stripe("checkout/sessions/" + cs);
    if (!paidFor(s, user.id)) return out(req, 200, { ok: true, member: false });   /* not paid (yet): a slow bank transfer arrives through the webhook */
    const r = await db("rpc/school_paid_apply", { method: "POST", body: { p_session: String(s.id), p_uid: user.id, p_amount: Number(s.amount_total) || 0, p_currency: String(s.currency || "") } });
    if (!r.ok) { console.error("apply", r.status, JSON.stringify(r.j).slice(0, 200)); return out(req, 502, { error: "failed" }); }
    return out(req, 200, { ok: true, member: r.j === true });
  }
  if (["save", "del", "order", "settings", "give", "people"].indexOf(a) < 0) return out(req, 400, { error: "bad_action" });
  if (!owner) return out(req, 403, { error: "owner_only" });
  if (a === "save") {
    const l = cleanLesson(b.lesson); if (!l) return out(req, 400, { error: "bad_lesson" });
    const id = String(b.lesson.id || "");
    if (id) {
      if (!UUID.test(id)) return out(req, 400, { error: "bad_id" });
      const r = await db("school_lessons?id=eq." + id, { method: "PATCH", body: { ...l, updated_at: new Date().toISOString() }, prefer: "return=representation" });
      if (!r.ok || !Array.isArray(r.j) || !r.j[0]) return out(req, r.ok ? 404 : 502, { error: r.ok ? "not_found" : "failed" });
      return out(req, 200, { ok: true, id: r.j[0].id });
    }
    const n = await db("school_lessons?select=pos&order=pos.desc&limit=1"); if (!n.ok) return out(req, 502, { error: "failed" });
    const cnt = await db("school_lessons?select=id&limit=500"); if (Array.isArray(cnt.j) && cnt.j.length >= 500) return out(req, 400, { error: "full" });
    const r = await db("school_lessons", { method: "POST", body: { ...l, pos: (Array.isArray(n.j) && n.j[0] ? Number(n.j[0].pos) || 0 : 0) + 1 }, prefer: "return=representation" });
    if (!r.ok || !Array.isArray(r.j) || !r.j[0]) return out(req, 502, { error: "failed" });
    return out(req, 200, { ok: true, id: r.j[0].id });
  }
  if (a === "del") {
    const id = String(b.id || ""); if (!UUID.test(id)) return out(req, 400, { error: "bad_id" });
    const r = await db("school_lessons?id=eq." + id, { method: "DELETE" }); return out(req, r.ok ? 200 : 502, r.ok ? { ok: true } : { error: "failed" });
  }
  if (a === "order") {
    const ids = (Array.isArray(b.ids) ? b.ids : []).map(String); if (!ids.length || ids.length > 500 || ids.some((x: string) => !UUID.test(x))) return out(req, 400, { error: "bad_ids" });
    const r = await db("rpc/school_lessons_order", { method: "POST", body: { p_ids: ids } }); return out(req, r.ok ? 200 : 502, r.ok ? { ok: true } : { error: "failed" });
  }
  if (a === "settings") {
    const s = cleanSettings(b); if (!s) return out(req, 400, { error: "bad_price" });
    const r = await db("school_settings?on_conflict=id", { method: "POST", body: { id: "main", ...s, updated_at: new Date().toISOString() }, prefer: "resolution=merge-duplicates,return=minimal" });
    if (!r.ok) return out(req, 502, { error: "failed" });
    return out(req, 200, { ok: true, cents: s.price_cents, currency: s.currency, later: s.later_cents || 0, open: s.selling, selling: s.selling && key, stripe: key });
  }
  if (a === "give") {
    const id = String(b.uid || ""); if (!UUID.test(id)) return out(req, 400, { error: "bad_uid" });
    const r = b.on === true ? await db("school_access?on_conflict=user_id", { method: "POST", body: { user_id: id, how: "gift" }, prefer: "resolution=ignore-duplicates,return=minimal" })
      : await db("school_access?user_id=eq." + id + "&how=eq.gift", { method: "DELETE" });
    return out(req, r.ok ? 200 : 502, r.ok ? { ok: true } : { error: "failed" });
  }
  const p = await db("school_access?select=user_id,how&order=created_at.desc&limit=5000"); if (!p.ok) return out(req, 502, { error: "failed" });
  return out(req, 200, { ok: true, people: (Array.isArray(p.j) ? p.j : []).map((x: any) => ({ id: x.user_id, how: x.how })) });
});
