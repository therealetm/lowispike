// page-import: the request handler, with everything it touches handed in (io), so it runs the same in the tests and on the server.
// See index.ts for what the function is and how to call it (two actions: {url, src?} reads a page, {pics:[...]} copies pictures).
import { LIM, PIC_BASE, fetchPic, norm, picUrl, run } from "./core.ts";

export type IO = {
  user: (req: Request) => Promise<{ id: string; anon: boolean } | null>;                       // the signed-in person, or null
  rate: (bucket: string, subject: string, max: number, global: number) => Promise<boolean>;    // false = over the limit
  fetch: (url: string, init?: RequestInit) => Promise<Response>;                               // the outside world
  now: () => number;
  // 25 Dec 2026, the second action (pictures). Only that action uses these two.
  pic: (url: string, init?: RequestInit) => Promise<Response>;                                 // a picture host; only ever an address that passed picUrl
  put: (path: string, bytes: Uint8Array, type: string) => Promise<boolean>;                    // into our bucket "media"; false = not stored
};
const ORIGINS = [/^https:\/\/therealetm\.github\.io$/, /^https:\/\/(www\.)?lowispike\.com$/, /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/, /^capacitor:\/\/localhost$/];
function cors(req: Request): Record<string, string> {
  const o = req.headers.get("origin") || "";
  return { "Access-Control-Allow-Origin": ORIGINS.some((r) => r.test(o)) ? o : "https://therealetm.github.io", "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type", "Access-Control-Allow-Methods": "POST, OPTIONS", Vary: "Origin" };
}
// notfound is 422 on purpose: a 404 from this address means "the function is not deployed" to the app
export const STATUS: Record<string, number> = { method: 405, body: 400, signin: 401, link: 400, many: 400, limit: 429, notfound: 422, empty: 422, redirect: 422, big: 422, slow: 504, fetch: 502, fail: 500 };

// ---- the second action: copy pictures into our own storage (25 Dec 2026) ----
export type PicAnswer = { from: string; to?: string; why?: string };
type Pic = { ok: true; bytes: Uint8Array; ext: string; type: string } | { ok: false; why: string };   // what core.ts fetchPic answers
const UID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const hex = (b: ArrayBuffer) => Array.from(new Uint8Array(b)).map((x) => x.toString(16).padStart(2, "0")).join("");
// One answer per address, in the order sent: {from, to} (to = the copy's public address in the member's own folder) or {from, why}.
// why: link (not a listed picture host: never requested) · redirect · notfound · big · type (not a JPEG, PNG or WebP by its bytes) ·
// fetch · slow (5 s for one picture, or the call's 20 s were over) · store (our storage did not take it).
// At most 4 are read at a time; the same address twice is read once. The name is fixed by the bytes: link-<first 20 hex of their
// SHA-256>.<jpg|png|webp>, so the caller chooses neither the name nor the folder nor the type.
export async function pics(list: string[], uid: string, io: IO, o?: { ms?: number; total?: number; max?: number }): Promise<PicAnswer[]> {
  const total = (o && o.total) || LIM.picsMs, each = (o && o.ms) || LIM.picMs, start = Date.now();
  const left = () => total - (Date.now() - start);
  const asked = list.map((from) => ({ from: String(from).slice(0, LIM.url), u: UID.test(uid) ? (picUrl(from, "") as string) : "" }));
  const todo = [...new Set(asked.filter((x) => x.u).map((x) => x.u))], done = new Map<string, { to?: string; why?: string }>();
  const one = async (u: string): Promise<{ to?: string; why?: string }> => {
    const ms = Math.min(each, left()); if (ms <= 0) return { why: "slow" };
    const r = (await fetchPic(u, io.pic, { ms, max: o && o.max })) as Pic;
    if (!r.ok) return { why: r.why };
    const path = uid + "/link-" + hex(await crypto.subtle.digest("SHA-256", r.bytes as unknown as BufferSource)).slice(0, 20) + "." + r.ext;
    const rest = left(); if (rest <= 0) return { why: "slow" };
    let timer: ReturnType<typeof setTimeout> | undefined;
    const late = new Promise<null>((res) => { timer = setTimeout(() => res(null), rest); });
    try {
      const ok = await Promise.race([Promise.resolve().then(() => io.put(path, r.bytes, r.type)).catch(() => false), late]);
      return ok === null ? { why: "slow" } : ok === true ? { to: PIC_BASE + path } : { why: "store" };
    } finally { clearTimeout(timer); }
  };
  let next = 0;
  const worker = async () => { while (next < todo.length) { const u = todo[next++]; let a: { to?: string; why?: string }; try { a = await one(u); } catch (_e) { a = { why: "fetch" }; } done.set(u, a); } };
  await Promise.all(Array.from({ length: Math.min(LIM.picsAtOnce, todo.length) }, worker));
  return asked.map((x) => (x.u ? { from: x.from, ...(done.get(x.u) || { why: "slow" }) } : { from: x.from, why: "link" }));
}

export async function handle(req: Request, io: IO): Promise<Response> {
  const h = cors(req);
  const out = (b: Record<string, unknown>) => new Response(JSON.stringify(b), { status: b.ok ? 200 : STATUS[String(b.why)] || 400, headers: { ...h, "Content-Type": "application/json", "Cache-Control": "no-store" } });
  if (req.method === "OPTIONS") return new Response("ok", { headers: h });
  if (req.method !== "POST") return out({ ok: false, why: "method" });
  // members only: no guest, no anonymous session
  const me = await io.user(req);
  if (!me || !me.id || me.anon) return out({ ok: false, why: "signin" });
  let body: { url?: unknown; src?: unknown; pics?: unknown } = {}, size = 0;
  // 2,000 characters for a bring-over; 14,000 for the picture action (24 addresses of at most 500)
  try { const t = await req.text(); size = t.length; if (size > 14000) return out({ ok: false, why: "body" }); body = JSON.parse(t); } catch (_e) { return out({ ok: false, why: "body" }); }
  if (!body || typeof body !== "object" || Array.isArray(body)) return out({ ok: false, why: "body" });
  const hour = new Date(io.now()).toISOString().slice(0, 13);
  if (body.pics !== undefined) {
    // POST {pics: [address, ...]}: copy these pictures into the caller's own folder of our storage
    const list = body.pics;
    if (!Array.isArray(list) || !list.length) return out({ ok: false, why: "body" });
    if (list.length > LIM.pics) return out({ ok: false, why: "many" });
    if (list.some((x) => typeof x !== "string")) return out({ ok: false, why: "body" });
    if (!UID.test(me.id)) return out({ ok: false, why: "signin" });
    // when no address is one we read, the call costs nothing and reaches nobody
    if (!list.some((x) => picUrl(x, ""))) return out({ ok: true, pics: list.map((from) => ({ from: String(from).slice(0, LIM.url), why: "link" })) });
    // one call = one take of the same counter as a bring-over
    if (!(await io.rate("page-import:" + hour, me.id, LIM.perHour, LIM.allPerHour))) return out({ ok: false, why: "limit" });
    let got: PicAnswer[];
    try { got = await pics(list as string[], me.id, io); } catch (_e) { return out({ ok: false, why: "fetch" }); }
    return out({ ok: true, pics: got });
  }
  if (size > 2000 || typeof body.url !== "string") return out({ ok: false, why: "body" });
  const want = body.src === "beacons" ? "beacons" : "linktree";
  // an address that cannot be read costs nothing and reaches nobody
  if (!norm(body.url, want)) return out({ ok: false, why: "link" });
  // 10 an hour per member, 600 an hour for everyone together
  if (!(await io.rate("page-import:" + hour, me.id, LIM.perHour, LIM.allPerHour))) return out({ ok: false, why: "limit" });
  let r: Record<string, unknown>;
  try { r = await run(body.url, want, io.fetch); } catch (_e) { r = { ok: false, why: "fetch" }; }
  return out(r);
}
