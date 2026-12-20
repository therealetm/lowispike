// share-in: the request handler, with everything it touches handed in (io), so it runs the same in the tests and on the server.
// See index.ts for what the function is and how to call it.
import { clip, hashKey, newKey, okKey, okShortcut, pick, platOf, postId, row, safeEqual, say, SAY } from "./rules.ts";
import type { Meta } from "./rules.ts";

export type IO = {
  db: (path: string, init?: RequestInit) => Promise<Response>; // PostgREST as the service role
  user: (req: Request) => Promise<string>;                      // the signed-in person's id, or ""
  owner: (req: Request) => Promise<boolean>;                    // public.is_app_owner() for this session
  rate: (bucket: string, subject: string, max: number, global: number) => Promise<boolean>; // false = over the limit
  meta: (url: string, plat: string) => Promise<Meta | null>;    // title, creator, cover of the link (may fail: null)
  check: (uid: string, title: string, url: string, lang: string) => Promise<{ fits: boolean; why: string }>;
  ip: (req: Request) => string;
  now: () => number;
  rnd: () => number;
};
// per person: 12 posts an hour, 40 a day. Per address (keyed calls, before the key is looked at): 60 an hour. Key changes: 10 a day.
export const LIMITS = { hour: 12, day: 40, ip: 60, keys: 10, hourAll: 2000, dayAll: 10000, ipAll: 6000, keysAll: 2000 };
const ORIGINS = [/^https:\/\/therealetm\.github\.io$/, /^https:\/\/(www\.)?lowispike\.com$/, /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/, /^capacitor:\/\/localhost$/];
function cors(req: Request): Record<string, string> {
  const o = req.headers.get("origin") || "";
  return { "Access-Control-Allow-Origin": ORIGINS.some((r) => r.test(o)) ? o : "https://therealetm.github.io", "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type", "Access-Control-Allow-Methods": "POST, OPTIONS", Vary: "Origin" };
}
const STATUS: Record<string, number> = { link: 400, key: 401, limit: 429, off_topic: 422, removed: 403, fail: 502, sign_in: 401, bad_action: 400, bad_request: 400, not_owner: 403, body: 400, method: 405 };
const enc = encodeURIComponent;
const ZERO = "0".repeat(64);

type Out = { ok: true; id: string; dup?: boolean } | { ok: false; error: string; why?: string };

// one link into the posts table as this person: the same row, limits and checks whichever way it came in
export async function postAs(io: IO, uid: string, text: unknown, lang: string): Promise<Out> {
  const url = pick(text); if (!url) return { ok: false, error: "link" };
  const plat = platOf(url);
  // someone removed from the community cannot post (the app's own inserts are stopped by the same table through row level security)
  const k = await io.db("community_kicks?select=user_id&user_id=eq." + enc(uid) + "&limit=1");
  if (k.ok) { const a = await k.json(); if (Array.isArray(a) && a.length) return { ok: false, error: "removed" }; }
  // the same link from the same person is one post (a Shortcut run twice, a double tap)
  const d = await io.db("posts?select=id&user_id=eq." + enc(uid) + "&url=eq." + enc(url) + "&limit=1");
  if (d.ok) { const a = await d.json(); if (Array.isArray(a) && a[0] && a[0].id) return { ok: true, id: String(a[0].id), dup: true }; }
  const t = new Date(io.now()).toISOString();
  if (!(await io.rate("share-in:" + t.slice(0, 13), uid, LIMITS.hour, LIMITS.hourAll))) return { ok: false, error: "limit" };
  if (!(await io.rate("share-in-d:" + t.slice(0, 10), uid, LIMITS.day, LIMITS.dayAll))) return { ok: false, error: "limit" };
  let meta: Meta | null = null; try { meta = await io.meta(url, plat); } catch (_e) { meta = null; }
  let ck = { fits: true, why: "" }; try { ck = await io.check(uid, clip(meta && meta.title, 300), url, lang); } catch (_e) { /* the check could not answer: the post goes through, as in the app */ }
  if (ck.fits === false) return { ok: false, error: "off_topic", why: clip(ck.why, 200) };
  let who = "", lv = 1;
  const p = await io.db("profiles?select=name,lv&id=eq." + enc(uid) + "&limit=1");
  if (p.ok) { const a = await p.json(); if (Array.isArray(a) && a[0]) { who = a[0].name || ""; lv = a[0].lv || 1; } }
  const r = row({ id: postId(io.now(), io.rnd()), uid, who, lv, url, meta });
  const w = await io.db("posts", { method: "POST", headers: { Prefer: "return=minimal" }, body: JSON.stringify(r) });
  if (!w.ok) return { ok: false, error: "fail" };
  return { ok: true, id: r.id };
}

export async function handle(req: Request, io: IO): Promise<Response> {
  const json = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { ...cors(req), "Content-Type": "application/json" } });
  const fail = (e: string, extra: Record<string, unknown> = {}) => json(STATUS[e] || 400, { ok: false, error: e, ...extra });
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors(req) });
  if (req.method !== "POST") return fail("method");
  let b: Record<string, unknown> = {};
  try { const raw = await req.text(); if (raw.length > 8000) return fail("body"); const j = JSON.parse(raw); if (j && typeof j === "object" && !Array.isArray(j)) b = j; else return fail("body"); } catch (_e) { return fail("body"); }
  const lang = SAY[String(b.lang || "")] ? String(b.lang) : "en";
  const action = clip(b.action, 24);

  // ---- a personal share key: it posts one link to For You as its owner, and does nothing else ----
  if (b.key !== undefined) {
    const plain = b.format !== "json";
    const answer = (code: string, status: number, extra: Record<string, unknown> = {}) => plain
      ? new Response(say(code, lang), { status, headers: { ...cors(req), "Content-Type": "text/plain; charset=utf-8" } })
      : json(status, { ok: status < 300, ...(status < 300 ? {} : { error: code }), say: say(code, lang), ...extra });
    if (action && action !== "post") return answer("fail", 400);
    const hour = new Date(io.now()).toISOString().slice(0, 13);
    if (!(await io.rate("share-in-ip:" + hour, "ip:" + io.ip(req), LIMITS.ip, LIMITS.ipAll))) return answer("limit", 429);
    // the key is never logged, never stored and never sent back; only its hash is compared
    const hash = okKey(b.key) ? await hashKey(b.key) : "";
    let uid = "", stored = ZERO;
    if (hash) {
      const r = await io.db("share_keys?select=user_id,key_hash&key_hash=eq." + hash + "&limit=1");
      if (r.ok) { const a = await r.json(); if (Array.isArray(a) && a[0]) { stored = String(a[0].key_hash || ZERO); uid = String(a[0].user_id || ""); } }
    }
    if (!safeEqual(stored, hash || "x".repeat(64)) || !uid) return answer("key", 401);
    const o = await postAs(io, uid, b.url, lang);
    if (!o.ok) return answer(o.error, STATUS[o.error] || 400, o.why ? { why: o.why } : {});
    try { await io.db("rpc/share_key_used", { method: "POST", body: JSON.stringify({ p_hash: hash }) }); } catch (_e) { /* only a counter */ }
    return answer(o.dup ? "dup" : "done", 200, { id: o.id, ...(o.dup ? { dup: true } : {}) });
  }

  // ---- the shortcut's iCloud link: anyone may read it, only the owner sets it ----
  if (action === "shortcut") {
    const r = await io.db("share_in_config?select=v&k=eq.shortcut&limit=1"); let link = "";
    if (r.ok) { const a = await r.json(); if (Array.isArray(a) && a[0] && okShortcut(a[0].v)) link = a[0].v; }
    return json(200, { ok: true, link });
  }
  const KNOWN = ["post", "key_status", "key_new", "key_revoke", "shortcut_set"];
  if (KNOWN.indexOf(action) < 0) return fail("bad_action");
  const uid = await io.user(req); if (!uid) return fail("sign_in");

  if (action === "post") {
    const o = await postAs(io, uid, b.url, lang);
    return o.ok ? json(200, o) : fail(o.error, o.why ? { why: o.why } : {});
  }
  if (action === "key_status") {
    const r = await io.db("share_keys?select=created_at,used_at,uses&user_id=eq." + enc(uid) + "&limit=1");
    const a = r.ok ? await r.json() : [], k = Array.isArray(a) ? a[0] : null;
    return json(200, { ok: true, has: !!k, created_at: k ? k.created_at : null, used_at: k ? k.used_at : null, uses: k ? Number(k.uses) || 0 : 0 });
  }
  if (action === "key_new") {
    // a new key replaces the old one (one row per person), so "New key" is also how a lost key stops working
    if (!(await io.rate("share-in-key:" + new Date(io.now()).toISOString().slice(0, 10), uid, LIMITS.keys, LIMITS.keysAll))) return fail("limit");
    const key = newKey(), key_hash = await hashKey(key);
    const w = await io.db("share_keys?on_conflict=user_id", { method: "POST", headers: { Prefer: "resolution=merge-duplicates,return=minimal" },
      body: JSON.stringify({ user_id: uid, key_hash, created_at: new Date(io.now()).toISOString(), used_at: null, uses: 0 }) });
    if (!w.ok) return fail("fail");
    return json(200, { ok: true, key }); // shown once; the server cannot show it again
  }
  if (action === "key_revoke") {
    const w = await io.db("share_keys?user_id=eq." + enc(uid), { method: "DELETE", headers: { Prefer: "return=minimal" } });
    return w.ok ? json(200, { ok: true }) : fail("fail");
  }
  // shortcut_set
  if (!(await io.owner(req))) return fail("not_owner");
  const link = b.link === "" ? "" : okShortcut(b.link) ? b.link : null;
  if (link === null) return fail("bad_request");
  const w = await io.db("share_in_config?on_conflict=k", { method: "POST", headers: { Prefer: "resolution=merge-duplicates,return=minimal" }, body: JSON.stringify({ k: "shortcut", v: link, updated_at: new Date(io.now()).toISOString() }) });
  return w.ok ? json(200, { ok: true, link }) : fail("fail");
}
