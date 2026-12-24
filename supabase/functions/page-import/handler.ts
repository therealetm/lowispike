// page-import: the request handler, with everything it touches handed in (io), so it runs the same in the tests and on the server.
// See index.ts for what the function is and how to call it.
import { LIM, norm, run } from "./core.ts";

export type IO = {
  user: (req: Request) => Promise<{ id: string; anon: boolean } | null>;                       // the signed-in person, or null
  rate: (bucket: string, subject: string, max: number, global: number) => Promise<boolean>;    // false = over the limit
  fetch: (url: string, init?: RequestInit) => Promise<Response>;                               // the outside world
  now: () => number;
};
const ORIGINS = [/^https:\/\/therealetm\.github\.io$/, /^https:\/\/(www\.)?lowispike\.com$/, /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/, /^capacitor:\/\/localhost$/];
function cors(req: Request): Record<string, string> {
  const o = req.headers.get("origin") || "";
  return { "Access-Control-Allow-Origin": ORIGINS.some((r) => r.test(o)) ? o : "https://therealetm.github.io", "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type", "Access-Control-Allow-Methods": "POST, OPTIONS", Vary: "Origin" };
}
// notfound is 422 on purpose: a 404 from this address means "the function is not deployed" to the app
export const STATUS: Record<string, number> = { method: 405, body: 400, signin: 401, link: 400, limit: 429, notfound: 422, empty: 422, redirect: 422, big: 422, slow: 504, fetch: 502, fail: 500 };

export async function handle(req: Request, io: IO): Promise<Response> {
  const h = cors(req);
  const out = (b: Record<string, unknown>) => new Response(JSON.stringify(b), { status: b.ok ? 200 : STATUS[String(b.why)] || 400, headers: { ...h, "Content-Type": "application/json", "Cache-Control": "no-store" } });
  if (req.method === "OPTIONS") return new Response("ok", { headers: h });
  if (req.method !== "POST") return out({ ok: false, why: "method" });
  // members only: no guest, no anonymous session
  const me = await io.user(req);
  if (!me || !me.id || me.anon) return out({ ok: false, why: "signin" });
  let body: { url?: unknown; src?: unknown } = {};
  try { const t = await req.text(); if (t.length > 2000) return out({ ok: false, why: "body" }); body = JSON.parse(t); } catch (_e) { return out({ ok: false, why: "body" }); }
  if (!body || typeof body !== "object" || typeof body.url !== "string") return out({ ok: false, why: "body" });
  const want = body.src === "beacons" ? "beacons" : "linktree";
  // an address that cannot be read costs nothing and reaches nobody
  if (!norm(body.url, want)) return out({ ok: false, why: "link" });
  // 10 an hour per member, 600 an hour for everyone together
  const hour = new Date(io.now()).toISOString().slice(0, 13);
  if (!(await io.rate("page-import:" + hour, me.id, LIM.perHour, LIM.allPerHour))) return out({ ok: false, why: "limit" });
  let r: Record<string, unknown>;
  try { r = await run(body.url, want, io.fetch); } catch (_e) { r = { ok: false, why: "fetch" }; }
  return out(r);
}
