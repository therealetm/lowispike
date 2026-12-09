// stone-letter (9 Dec 2026, letters on stone; Emmanuel: "an interface like Ask FM, but for the companion, which anyone can put into
// the bio ... they can do it anonymous, or they can sign in"). The public letter page (lowispike.com/mail/#<handle>) talks only to this
// function. Deploy WITHOUT the JWT check: anyone may call it, so it checks everything itself.
//   {action:"box", handle}                         -> {ok, name, ca, cb, open, lv} (the companion to draw) or {error:"who"}
//   {action:"send", handle, body, name, hp, ms}    -> {ok, arrive_at, tier, hours} or {error}
// Abuse protection: only POST from the app's own pages, a small body (4 KB), a hidden field bots fill in (hp), at least 3 s between
// opening the page and sending (ms), a per-instance throttle by address, and in the database (stone_letter_web, service role only):
// the same text checks as the app (links, phone numbers, unkind words), 3 letters an hour and 8 a day per address, 10 a day per
// account, 30 web letters a day into one cave, the receiver's blocks, and the receiver decides what stays in their cave. The address
// itself is never stored: only a salted SHA-256 of it, so a receiver can block an anonymous writer. The travel time is set by the
// database from the writer's companion (no account: the slowest, 7 days). The project has no captcha; see TICKETS.md.
const URL0 = Deno.env.get("SUPABASE_URL")!, ANON = Deno.env.get("SUPABASE_ANON_KEY")!, SRK = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const ORIGINS = [/^https:\/\/therealetm\.github\.io$/, /^https:\/\/(www\.)?lowispike\.com$/, /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/];
function cors(req: Request): Record<string, string> { const o = req.headers.get("origin") || ""; return { "Access-Control-Allow-Origin": ORIGINS.some((r) => r.test(o)) ? o : "https://lowispike.com", "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type", "Access-Control-Allow-Methods": "POST, OPTIONS", Vary: "Origin" }; }
const out = (req: Request, s: number, b: unknown) => new Response(JSON.stringify(b), { status: s, headers: { ...cors(req), "Content-Type": "application/json", "Cache-Control": "no-store" } });
const HANDLE = /^[a-z0-9][a-z0-9-]{2,30}[a-z0-9]$/;
async function rpc(fn: string, args: Record<string, unknown>) {
  const r = await fetch(URL0 + "/rest/v1/rpc/" + fn, { method: "POST", headers: { apikey: SRK, Authorization: "Bearer " + SRK, "Content-Type": "application/json" }, body: JSON.stringify(args) });
  if (!r.ok) { console.error("rpc", fn, r.status, (await r.text()).slice(0, 300)); return null; }
  return await r.json();
}
async function sha(s: string) { const d = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)); return [...new Uint8Array(d)].map((b) => b.toString(16).padStart(2, "0")).join(""); }
function ipOf(req: Request) { return (req.headers.get("cf-connecting-ip") || (req.headers.get("x-forwarded-for") || "").split(",")[0] || req.headers.get("x-real-ip") || "").trim().slice(0, 64); }
/* a first, cheap line in front of the database: 6 calls a minute per address on this instance */
const seen = new Map<string, number[]>();
function busy(key: string, n: number) {
  const now = Date.now(), list = (seen.get(key) || []).filter((t) => now - t < 60e3); list.push(now); seen.set(key, list);
  if (seen.size > 5000) { for (const [k, v] of seen) if (!v.some((t) => now - t < 60e3)) seen.delete(k); }
  return list.length > n;
}
/* the writer, when signed in (a user token; the public key alone is no one) */
async function writer(req: Request): Promise<string | null> {
  const auth = req.headers.get("authorization") || ""; if (!/^Bearer\s+ey/.test(auth)) return null;
  try { const u = await fetch(URL0 + "/auth/v1/user", { headers: { apikey: ANON, Authorization: auth } }); if (!u.ok) return null; const j = await u.json(); return j && typeof j.id === "string" && /^[0-9a-f-]{36}$/i.test(j.id) ? j.id : null; } catch (_e) { return null; }
}
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors(req) });
  if (req.method !== "POST") return out(req, 405, { error: "method" });
  const o = req.headers.get("origin") || ""; if (o && !ORIGINS.some((r) => r.test(o))) return out(req, 403, { error: "origin" });
  const raw = await req.text(); if (raw.length > 4096) return out(req, 413, { error: "long" });
  let b: Record<string, unknown> = {}; try { b = JSON.parse(raw); } catch (_e) { return out(req, 400, { error: "bad" }); }
  const ip = ipOf(req) || "none", handle = String(b.handle || "").toLowerCase();
  if (!HANDLE.test(handle)) return out(req, 400, { error: "who" });
  if (b.action === "box") {
    if (busy("b:" + ip, 30)) return out(req, 429, { error: "slow" });
    const j = await rpc("stone_letter_box_public", { p_handle: handle }); if (!j) return out(req, 503, { error: "off" });
    return out(req, j.ok ? 200 : 404, j);
  }
  if (b.action !== "send") return out(req, 400, { error: "bad" });
  if (busy("s:" + ip, 6)) return out(req, 429, { error: "slow" });
  if (typeof b.hp === "string" && b.hp.trim()) return out(req, 200, { ok: true, tier: 4, hours: 168, arrive_at: new Date(Date.now() + 168 * 3600e3).toISOString() });   /* a bot: it thinks it worked */
  if (!(Number(b.ms) >= 3000)) return out(req, 400, { error: "slow" });
  const body = typeof b.body === "string" ? b.body.replace(/\r\n?/g, "\n").trim() : "", name = typeof b.name === "string" ? b.name.slice(0, 60) : "";
  if (!body) return out(req, 400, { error: "empty" });
  if (body.length > 500) return out(req, 400, { error: "long" });
  const salt = Deno.env.get("STONE_SALT") || (await sha("stone:" + SRK));
  const hash = await sha(ip + "|" + salt), from = await writer(req);
  const j = await rpc("stone_letter_web", { p_handle: handle, p_body: body, p_name: name, p_hash: hash, p_from: from });
  if (!j) return out(req, 503, { error: "off" });
  return out(req, j.ok ? 200 : 400, j);
});
