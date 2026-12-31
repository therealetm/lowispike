// stripe-webhook (30 Nov 2026): Stripe calls this when a checkout is paid. The signature (STRIPE_WEBHOOK_SECRET) is checked, every
// session counts once (public.credit_purchases), then the pack's credits are added (public.ai_credit_give). Deploy without JWT check.
// 20 Dec 2026: a session with metadata lowi_kind "school" gives the Creator School's keys instead (public.school_paid_apply).
const URL0 = Deno.env.get("SUPABASE_URL")!, SRK = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const H = { apikey: SRK, Authorization: "Bearer " + SRK, "Content-Type": "application/json" };
async function hmac(secret: string, msg: string) {
  const k = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return [...new Uint8Array(await crypto.subtle.sign("HMAC", k, new TextEncoder().encode(msg)))].map((x) => x.toString(16).padStart(2, "0")).join("");
}
function same(a: string, b: string) { if (a.length !== b.length) return false; let d = 0; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i); return d === 0; }
Deno.serve(async (req) => {
  if (req.method !== "POST") return new Response("method", { status: 405 });
  const secret = Deno.env.get("STRIPE_WEBHOOK_SECRET") || ""; if (!secret) return new Response("not configured", { status: 503 });
  const body = await req.text(), sig = req.headers.get("stripe-signature") || "";
  const parts = Object.fromEntries(sig.split(",").map((x) => x.split("=", 2) as [string, string]).filter((x) => x.length === 2)) as Record<string, string>;
  const t = Number(parts.t || 0), v1s = sig.split(",").filter((x) => x.startsWith("v1=")).map((x) => x.slice(3));
  if (!t || Math.abs(Date.now() / 1000 - t) > 600) return new Response("old", { status: 400 });
  const want = await hmac(secret, t + "." + body); if (!v1s.some((v) => same(v, want))) return new Response("signature", { status: 400 });
  const ev = JSON.parse(body);
  /* 31 Dec 2026, the shop: money given back in Stripe takes the sale out of the seller's count (needs the event charge.refunded; without it the owner marks it in the app) */
  if (ev.type === "charge.refunded") {
    const c = ev.data?.object || {}, pi = String(typeof c.payment_intent === "string" ? c.payment_intent : ""); if (c.refunded !== true || !pi) return new Response("ok");
    const ur = await fetch(URL0 + "/rest/v1/rpc/shop_sale_undo", { method: "POST", headers: H, body: JSON.stringify({ p_key: pi }) }); await ur.body?.cancel(); return ur.ok ? new Response("ok") : new Response("db", { status: 500 });
  }
  if (ev.type !== "checkout.session.completed" && ev.type !== "checkout.session.async_payment_succeeded") return new Response("ok");
  const s = ev.data?.object || {}; if (s.payment_status !== "paid") return new Response("ok");
  /* 20 Dec 2026 Creator School: a one-time payment for the keys (supabase/functions/school "checkout"). Once per session, for good. */
  if (s.metadata?.lowi_kind === "school") {
    const su = String(s.metadata?.uid || "");
    if (s.mode !== "payment" || !/^[0-9a-f-]{36}$/i.test(su)) return new Response("ok");
    const sr = await fetch(URL0 + "/rest/v1/rpc/school_paid_apply", { method: "POST", headers: H, body: JSON.stringify({ p_session: String(s.id), p_uid: su, p_amount: Number(s.amount_total) || 0, p_currency: String(s.currency || "eur") }) });
    if (!sr.ok) { console.error("school", sr.status, await sr.text()); return new Response("db", { status: 500 }); }   /* Stripe tries again later */
    return new Response("ok");
  }
  /* 31 Dec 2026, the shop: the function shop asks Stripe itself and writes the sale down once */
  if (s.metadata?.lowi_kind === "shop") {
    const pr = await fetch(URL0 + "/functions/v1/shop", { method: "POST", headers: H, body: JSON.stringify({ action: "paid", session: String(s.id) }) }); await pr.body?.cancel();
    return pr.ok ? new Response("ok") : new Response("shop", { status: 500 });   /* Stripe tries again later */
  }
  const uid = String(s.metadata?.uid || s.client_reference_id || ""), credits = Math.max(0, Math.min(10000, Number(s.metadata?.credits) || 0));
  if (!/^[0-9a-f-]{36}$/i.test(uid) || !credits) return new Response("ok");
  const r = await fetch(URL0 + "/rest/v1/rpc/credit_purchase_apply", { method: "POST", headers: H, body: JSON.stringify({ p_session: String(s.id), p_uid: uid, p_credits: credits, p_amount: Number(s.amount_total) || 0, p_currency: String(s.currency || "eur") }) });
  if (!r.ok) { console.error("apply", r.status, await r.text()); return new Response("db", { status: 500 }); }   /* Stripe tries again later */
  return new Response("ok");
});
