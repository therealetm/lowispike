// credits-buy (30 Nov 2026): opens a Stripe Checkout page for one AI credit pack. The signed-in person's id goes into the session's
// metadata; stripe-webhook adds the credits once Stripe says it is paid. Needs the STRIPE_SECRET_KEY secret (until then: not_configured).
import { PACKS } from "../_shared/packs.ts";
const ORIGINS = [/^https:\/\/therealetm\.github\.io$/, /^https:\/\/(www\.)?lowispike\.com$/, /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/];
const URL0 = Deno.env.get("SUPABASE_URL")!, ANON = Deno.env.get("SUPABASE_ANON_KEY")!;
function cors(req: Request): Record<string, string> { const o = req.headers.get("origin") || ""; return { "Access-Control-Allow-Origin": ORIGINS.some((r) => r.test(o)) ? o : "https://lowispike.com", "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type", "Access-Control-Allow-Methods": "POST, OPTIONS", Vary: "Origin" }; }
const out = (req: Request, s: number, b: unknown) => new Response(JSON.stringify(b), { status: s, headers: { ...cors(req), "Content-Type": "application/json" } });
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors(req) });
  if (req.method !== "POST") return out(req, 405, { error: "method" });
  const key = Deno.env.get("STRIPE_SECRET_KEY") || ""; if (!key) return out(req, 503, { error: "not_configured" });
  let b: Record<string, unknown> = {}; try { b = await req.json(); } catch (_e) { return out(req, 400, { error: "bad_request" }); }
  const pack = PACKS[String(b.pack || "")]; if (!pack) return out(req, 400, { error: "bad_pack" });
  const auth = req.headers.get("authorization") || "";
  const u = await fetch(URL0 + "/auth/v1/user", { headers: { apikey: ANON, Authorization: auth } }); if (!u.ok) return out(req, 401, { error: "sign_in" });
  const user = await u.json(); if (!user?.id) return out(req, 401, { error: "sign_in" });
  const back = "https://lowispike.com/studio/";
  const f = new URLSearchParams({ mode: "payment", success_url: back + "#credits-ok", cancel_url: back + "#credits-cancel", client_reference_id: user.id,
    "line_items[0][quantity]": "1", "line_items[0][price_data][currency]": "eur", "line_items[0][price_data][unit_amount]": String(pack.cents),
    "line_items[0][price_data][product_data][name]": pack.name, "metadata[uid]": user.id, "metadata[credits]": String(pack.credits) });
  if (user.email) f.set("customer_email", user.email);
  const r = await fetch("https://api.stripe.com/v1/checkout/sessions", { method: "POST", headers: { Authorization: "Bearer " + key, "Content-Type": "application/x-www-form-urlencoded" }, body: f });
  const j = await r.json(); if (!r.ok || !j.url) { console.error("stripe", r.status, JSON.stringify(j).slice(0, 300)); return out(req, 502, { error: "stripe" }); }
  return out(req, 200, { ok: true, url: j.url });
});
