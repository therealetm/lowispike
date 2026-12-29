// studio-mcp (27 Dec 2026, evening): "Connect your AI". A creator gives their own AI assistant a private link to their Studio.
// Through it the assistant reads their swipe file, writes a video script and queues it "ready to make". The assistant thinks and
// prepares, the Studio makes, and only a tap in the Studio spends credits. DECISIONS.md "27 Dec 2026 (evening): Connect your AI".
//
// Two doors, told apart by the address alone:
//
//   POST /functions/v1/studio-mcp/<token>      the assistant's door. The open Model Context Protocol (MCP) over Streamable HTTP:
//        stateless, one JSON message in, one JSON answer out (never an event stream), revision 2026-07-28 and the two before it
//        (2025-11-25, 2025-06-18). <token> is the whole secret: 32 random bytes, made here, shown to the person once. This database
//        keeps only its SHA-256, and a link is found by that hash. A wrong, switched-off or missing token, and the link of a person
//        who is no member any more, all get the same answer: 404 and nothing else. Never 401, never a word about whether it exists.
//        The tools (connect-core.ts): studio_overview, swipe_search, swipe_get, queue_video, queue_list, queue_remove, search, fetch.
//        None of them can change the account, read a photo, spend a credit, post anything or reach another person's data: every
//        read and write below carries the id of the person the link belongs to, taken from the link's own row, never from the request.
//
//   POST /functions/v1/studio-mcp              the Studio page's door, with the signed-in person's session (checked as ai-media
//        does). Members and the owner only (studio_member_uid). JSON {action}:
//          link_state            -> {on, since, used, waiting, saved, own, backed}      never the link itself
//          link_new              -> the same, plus {url}: the full link, this one time. Any older link is switched off.
//          link_off              -> {on: false}
//          queue_pull            -> {rows: [{id, created_at, body}]}                    the scripts that wait to be made
//          queue_done {id}       -> {ok}                                                the Studio took that script
//        Signed out -> 401 sign_in; not a member -> 403 members_only; no session at all -> the same 404 as an unknown link.
//
// Everything that needs no server is studio/connect-core.js, copied here as connect-core.ts, and the video maker's own rules are
// studio/remix-core.js, copied here as remix-core.ts (scripts/sync-connect-core.cjs). Tables and functions:
// supabase/tx/studio_connect_20261227.sql (row level security on, no policies: only this function's service role reaches them).
// Nothing is logged here: no link, no person, no request. Deploy: functions deploy studio-mcp (it checks the caller itself).
import CC from "./connect-core.ts";
import RC from "./remix-core.ts";

const ORIGINS = [/^https:\/\/therealetm\.github\.io$/, /^https:\/\/(www\.)?lowispike\.com$/, /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/, /^capacitor:\/\/localhost$/];
const URL0 = Deno.env.get("SUPABASE_URL")!, ANON = Deno.env.get("SUPABASE_ANON_KEY")!, SRK = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
/* A member's Swipe file in the Studio is the Studio's own videos plus the ones they saved. true: their assistant sees the same.
   false: only the videos they saved themselves (the owner's assistant always sees the Studio's). The owner's call; see DECISIONS.md. */
const SHARED_FOR_MEMBERS = true;
const LINKS_A_DAY = 20;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const JSON_H = { "Content-Type": "application/json" };
type Row = Record<string, unknown>;

/* ---------------- the database, always as the service role and always for ONE person ---------------- */
const sr = (path: string, init: RequestInit = {}) => fetch(URL0 + "/rest/v1/" + path, { ...init, headers: { apikey: SRK, Authorization: "Bearer " + SRK, ...JSON_H } });
async function call(fn: string, args: Row): Promise<unknown> {
  const r = await sr("rpc/" + fn, { method: "POST", body: JSON.stringify(args) }); if (!r.ok) { await r.body?.cancel(); throw new Error("db"); }
  return await r.json();
}
async function rows(path: string): Promise<Row[]> {
  const r = await sr(path); if (!r.ok) { await r.body?.cancel(); throw new Error("db"); }
  const j = await r.json(); return Array.isArray(j) ? j : [];
}
/* what a person's assistant may read: their own Studio account as it was last backed up and, for the owner (and members while
   SHARED_FOR_MEMBERS), the Studio's own swipe file */
async function studioOf(uid: string, owner: boolean) {
  if (!UUID.test(uid)) throw new Error("uid");
  const shared = owner || SHARED_FOR_MEMBERS;
  const [acc, cfg, full] = await Promise.all([
    rows("studio_accounts?user_id=eq." + uid + "&select=doc,updated_at&limit=1"),
    shared ? rows("studio_config?id=eq.main&select=data") : Promise.resolve([] as Row[]),
    shared ? rows("studio_cards_full?select=id,card") : Promise.resolve([] as Row[]),
  ]);
  const doc = acc[0] && typeof acc[0].doc === "object" ? acc[0].doc : null;
  return { doc, at: acc[0] ? String(acc[0].updated_at || "") : "", shared: shared ? { data: cfg[0]?.data || {}, full } : null };
}
const waitingOf = (uid: string) => { if (!UUID.test(uid)) throw new Error("uid"); return rows("studio_connect_queue?uid=eq." + uid + "&state=eq.waiting&select=id,created_at,body&order=created_at.desc&limit=" + CC.LIMITS.waiting); };

const jobsOf = (uid: string) => { if (!UUID.test(uid)) throw new Error("uid");
  return rows("studio_assistant_jobs?uid=eq." + uid + "&state=neq.deleted&select=id,created_at,kind,state,title,payload,files&order=created_at.desc&limit=20"); };
async function objectExists(path: string): Promise<boolean> {
  const dir = path.split("/").slice(0, -1).join("/"), name = path.split("/").pop();
  const r = await fetch(URL0 + "/storage/v1/object/list/studio-assistant",
    { method: "POST", headers: { apikey: SRK, Authorization: "Bearer " + SRK, ...JSON_H },
      body: JSON.stringify({ prefix: dir, search: name, limit: 10 }) });
  if (!r.ok) { await r.body?.cancel(); return false; }
  const j = await r.json();
  return Array.isArray(j) && j.some((o: Row) => o?.name === name);
}
async function signedDownload(path: string): Promise<string> {
  const r = await fetch(URL0 + "/storage/v1/object/sign/studio-assistant/" + path,
    { method: "POST", headers: { apikey: SRK, Authorization: "Bearer " + SRK, ...JSON_H },
      body: JSON.stringify({ expiresIn: 3600 }) });
  if (!r.ok) { await r.body?.cancel(); return ""; }
  const j = await r.json(); const rel = String(j?.signedURL || j?.signedUrl || "");
  return rel ? URL0 + "/storage/v1" + (rel.startsWith("/") ? rel : "/" + rel) : "";
}
function storeOf(uid: string, owner: boolean) {
  return {
    studio: () => studioOf(uid, owner),
    queueList: () => waitingOf(uid),
    queueAdd: (body: unknown) => call("studio_connect_queue_add", { p_uid: uid, p_body: body, p_waiting: CC.LIMITS.waiting, p_day: CC.LIMITS.day }),
    queueRemove: async (id: string) => UUID.test(id) && (await call("studio_connect_queue_set", { p_uid: uid, p_id: id, p_state: "removed" })) === true,
    jobsList: () => jobsOf(uid),
    uploadStart: async (jobId: string, filename: string, kind: string) => {
      if (!UUID.test(jobId)) return null;
      const job = (await jobsOf(uid)).find((j) => j.id === jobId);
      if (!job || job.state === "deleted" || job.state === "posted") return null;
      const path = uid + "/" + jobId + "/" + filename;
      const r = await fetch(URL0 + "/storage/v1/object/upload/sign/studio-assistant/" + path,
        { method: "POST", headers: { apikey: SRK, Authorization: "Bearer " + SRK, ...JSON_H }, body: "{}" });
      if (!r.ok) { await r.body?.cancel(); return null; }
      const j = await r.json();
      const rel = String(j?.url || "");
      if (!rel) return null;
      await call("studio_job_set", { p_uid: uid, p_id: jobId, p_state: "working", p_files: null });
      return { upload_url: URL0 + "/storage/v1" + (rel.startsWith("/") ? rel : "/" + rel), path, kind };
    },
    uploadComplete: async (jobId: string, files: Row[]) => {
      if (!UUID.test(jobId) || !Array.isArray(files) || !files.length) return false;
      const prefix = uid + "/" + jobId + "/";
      const clean: Row[] = [];
      for (const f of files.slice(0, CC.LIMITS.files)) {
        const path = String(f?.path || ""), kind = f?.kind === "video" ? "video" : "image";
        if (!path.startsWith(prefix) || path.includes("..")) return false;
        if (!(await objectExists(path))) return false;
        clean.push({ path, kind, name: String(f?.name || path.split("/").pop() || "").slice(0, 80) });
      }
      return (await call("studio_job_set", { p_uid: uid, p_id: jobId, p_state: "ready", p_files: clean })) === true;
    },
  };
}

/* ---------------- shared ---------------- */
async function sha256(text: string): Promise<string> {
  const d = new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text)));
  return Array.from(d).map((b) => b.toString(16).padStart(2, "0")).join("");
}
/* the request's text, read only up to `max` bytes: null when it is larger (said by its header, or found while reading) */
async function take(req: Request, max: number): Promise<string | null> {
  const n = Number(req.headers.get("content-length") || "0"); if (n > max) { await req.body?.cancel(); return null; }
  if (!req.body) return "";
  const reader = req.body.getReader(), parts: Uint8Array[] = []; let size = 0;
  for (;;) {
    const { done, value } = await reader.read(); if (done) break;
    size += value.byteLength; if (size > max) { await reader.cancel(); return null; }
    parts.push(value);
  }
  const all = new Uint8Array(size); let at = 0; for (const p of parts) { all.set(p, at); at += p.byteLength; }
  return new TextDecoder().decode(all);
}
/* the one answer to every link that is not one: nothing */
const gone = () => new Response(null, { status: 404 });

/* ---------------- the assistant's door ---------------- */
async function link(req: Request, token: string): Promise<Response> {
  const h = CC.CORS as Record<string, string>;
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: h });      /* a browser asking first: answered before anything is looked up */
  if (!CC.originOk(req.headers.get("origin"))) return new Response(null, { status: 403, headers: h });
  let who: Row | null;
  try { who = await call("studio_connect_use", { p_hash: await sha256(token), p_max: CC.LIMITS.calls }) as Row | null; } catch (_e) { return new Response(null, { status: 503, headers: h }); }
  if (!who || typeof who.uid !== "string" || !UUID.test(who.uid)) return gone();
  if (req.method !== "POST") return new Response(null, { status: 405, headers: { ...h, Allow: "POST, OPTIONS" } });
  const text = await take(req, CC.LIMITS.body);
  if (text == null) return new Response(JSON.stringify({ jsonrpc: "2.0", error: { code: CC.ERR.request, message: "Request too large" } }), { status: 413, headers: { ...h, ...JSON_H } });
  const headers: Record<string, string> = {};
  for (const k of ["mcp-protocol-version", "mcp-method", "mcp-name"]) { const v = req.headers.get(k); if (v != null) headers[k] = v; }
  let r: { status: number; body?: unknown };
  try { r = await CC.rpc({ headers, text }, { rc: RC, store: storeOf(who.uid, who.owner === true), over: who.over === true }); } catch (_e) { return new Response(null, { status: 500, headers: h }); }
  return r.body === undefined ? new Response(null, { status: r.status, headers: h }) : new Response(JSON.stringify(r.body), { status: r.status, headers: { ...h, ...JSON_H } });
}


/* ---------------- the OAuth assistant door (29 Dec 2026, primary; token link = fallback) ----------------
   GET  .../studio-mcp/.well-known/oauth-protected-resource -> RFC 9728 metadata naming Supabase Auth.
   POST .../studio-mcp with MCP JSON-RPC + OAuth Bearer token -> same tools, token's own user only.
   No/invalid token -> 401 + WWW-Authenticate so the client starts OAuth and the person approves at /oauth/consent.
   Signature verified against Supabase JWKS (ES256/RS256 only); claims checked in connect-core (claimsOk).
   Supabase does not yet bind aud to this resource (aud="authenticated"); client_id + pinned issuer + JWKS +
   own-user scoping compensate. See docs/studio-oauth-setup.md. Nothing about a token is logged. */
const b64url = (s: string) => { const b = s.replace(/-/g, "+").replace(/_/g, "/"); const bin = atob(b + "=".repeat((4 - b.length % 4) % 4)); return Uint8Array.from(bin, (c) => c.charCodeAt(0)); };
let jwksCache: { at: number; keys: Row[] } = { at: 0, keys: [] };
async function jwks(): Promise<Row[]> {
  if (Date.now() - jwksCache.at < 3600000 && jwksCache.keys.length) return jwksCache.keys;
  const r = await fetch(URL0 + "/auth/v1/.well-known/jwks.json"); if (!r.ok) { await r.body?.cancel(); throw new Error("jwks"); }
  const j = await r.json(); const keys = Array.isArray(j?.keys) ? j.keys : [];
  jwksCache = { at: Date.now(), keys }; return keys;
}
async function oauthWho(req: Request): Promise<{ uid: string; client: string } | null> {
  const m = /^Bearer\s+(\S+)$/.exec(req.headers.get("authorization") || ""); if (!m) return null;
  const parts = m[1].split("."); if (parts.length !== 3) return null;
  try {
    const head = JSON.parse(new TextDecoder().decode(b64url(parts[0])));
    const claims = JSON.parse(new TextDecoder().decode(b64url(parts[1])));
    if (!CC.claimsOk(claims, URL0)) return null;
    const alg = String(head?.alg || "");
    if (alg !== "ES256" && alg !== "RS256") return null;
    const keys = await jwks(); const key = keys.find((k) => k.kid === head.kid) || keys[0];
    if (!key) return null;
    const params = alg === "ES256" ? { name: "ECDSA", namedCurve: "P-256" } : { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" };
    const verifyParams = alg === "ES256" ? { name: "ECDSA", hash: "SHA-256" } : { name: "RSASSA-PKCS1-v1_5" };
    const pub = await crypto.subtle.importKey("jwk", key as JsonWebKey, params as AlgorithmIdentifier, false, ["verify"]);
    const ok = await crypto.subtle.verify(verifyParams as AlgorithmIdentifier, pub, b64url(parts[2]), new TextEncoder().encode(parts[0] + "." + parts[1]));
    return ok ? { uid: String(claims.sub), client: String(claims.client_id) } : null;
  } catch (_e) { return null; }
}
const challenge = () => new Response(JSON.stringify({ error: "unauthorized" }),
  { status: 401, headers: { ...(CC.CORS as Record<string, string>), ...JSON_H, "WWW-Authenticate": CC.challenge(URL0) } });
async function metadata(req: Request): Promise<Response> {
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: CC.CORS as Record<string, string> });
  if (req.method !== "GET") return new Response(null, { status: 405, headers: { ...(CC.CORS as Record<string, string>), Allow: "GET, OPTIONS" } });
  return new Response(JSON.stringify(CC.resourceMetadata(URL0)), { status: 200, headers: { ...(CC.CORS as Record<string, string>), ...JSON_H, "Cache-Control": "public, max-age=3600" } });
}
async function oauth(req: Request, text: string): Promise<Response> {
  const h = CC.CORS as Record<string, string>;
  if (!CC.originOk(req.headers.get("origin"))) return new Response(null, { status: 403, headers: h });
  const me = await oauthWho(req); if (!me) return challenge();
  let owner = false;
  try {
    const o = await fetch(URL0 + "/rest/v1/rpc/is_app_owner", { method: "POST", headers: { apikey: ANON, Authorization: req.headers.get("authorization") || "", ...JSON_H }, body: "{}" });
    owner = o.ok && (await o.json()) === true;
    if (!owner && (await call("studio_member_uid", { p: me.uid })) !== true) return new Response(null, { status: 403, headers: h });
    const use = await call("studio_oauth_use", { p_uid: me.uid, p_client: await sha256(me.client), p_max: CC.LIMITS.calls }) as Row | null;
    if (!use || use.ok !== true) return new Response(JSON.stringify({ jsonrpc: "2.0", error: { code: CC.ERR.request, message: "Daily limit reached" } }), { status: 429, headers: { ...h, ...JSON_H } });
  } catch (_e) { return new Response(null, { status: 503, headers: h }); }
  const headers: Record<string, string> = {};
  for (const k of ["mcp-protocol-version", "mcp-method", "mcp-name"]) { const v = req.headers.get(k); if (v != null) headers[k] = v; }
  let r: { status: number; body?: unknown };
  try { r = await CC.rpc({ headers, text }, { rc: RC, store: storeOf(me.uid, owner), over: false }); } catch (_e) { return new Response(null, { status: 500, headers: h }); }
  return r.body === undefined ? new Response(null, { status: r.status, headers: h }) : new Response(JSON.stringify(r.body), { status: r.status, headers: { ...h, ...JSON_H } });
}

/* ---------------- the Studio page's door ---------------- */
function cors(req: Request): Record<string, string> {
  const o = req.headers.get("origin") || "";
  return { "Access-Control-Allow-Origin": ORIGINS.some((r) => r.test(o)) ? o : "https://therealetm.github.io", "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type", "Access-Control-Allow-Methods": "POST, OPTIONS", Vary: "Origin" };
}
const out = (req: Request, status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { ...cors(req), ...JSON_H } });
async function who(req: Request): Promise<{ uid: string; owner: boolean }> {
  const auth = req.headers.get("authorization") || ""; if (!/^Bearer\s+\S+/.test(auth)) return { uid: "", owner: false };
  try {
    const u = await fetch(URL0 + "/auth/v1/user", { headers: { apikey: ANON, Authorization: auth } }); if (!u.ok) { await u.body?.cancel(); return { uid: "", owner: false }; }
    const j = await u.json(); const uid = typeof j?.id === "string" && UUID.test(j.id) ? j.id : ""; if (!uid) return { uid: "", owner: false };
    const o = await fetch(URL0 + "/rest/v1/rpc/is_app_owner", { method: "POST", headers: { apikey: ANON, Authorization: auth, ...JSON_H }, body: "{}" });
    return { uid, owner: o.ok && (await o.json()) === true };
  } catch (_e) { return { uid: "", owner: false }; }
}
/* the link's state for the page, with how much of the swipe file the assistant can see: saved = every video, own = those the
   person saved themselves (the page compares that with what is on the phone), backed = the account has a copy in the cloud */
async function stateOf(uid: string, owner: boolean): Promise<Row> {
  const [st, studio, links] = await Promise.all([call("studio_connect_state", { p_uid: uid }) as Promise<Row>, studioOf(uid, owner), call("studio_connect_links_list", { p_uid: uid }).catch(() => []) as Promise<Row[]>]);
  return { on: st?.on === true, since: st?.since || null, used: st?.used || null, waiting: Number(st?.waiting) || 0,
    links: Array.isArray(links) ? links : [], saved: CC.cardsOf(studio, RC).length, own: CC.rawCards({ doc: studio.doc }).length, backed: !!studio.doc };
}
async function app(req: Request, preRead?: string): Promise<Response> {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors(req) });
  if (!req.headers.get("authorization")) return gone();        /* an assistant that was given the bare address: the same nothing */
  if (req.method !== "POST") return out(req, 405, { error: "method" });
  const o = req.headers.get("origin") || ""; if (o && !ORIGINS.some((r) => r.test(o))) return out(req, 403, { error: "origin" });
  const text = preRead != null ? (preRead.length > CC.LIMITS.appBody ? null : preRead) : await take(req, CC.LIMITS.appBody); if (text == null) return out(req, 413, { error: "too_large" });
  let b: Row = {}; try { const j = JSON.parse(text); if (j && typeof j === "object" && !Array.isArray(j)) b = j; else throw new Error("shape"); } catch (_e) { return out(req, 400, { error: "bad_request" }); }
  const me = await who(req); if (!me.uid) return out(req, 401, { error: "sign_in" });
  try {
    if (!me.owner && (await call("studio_member_uid", { p: me.uid })) !== true) return out(req, 403, { error: "members_only" });
    if (b.action === "link_state") return out(req, 200, await stateOf(me.uid, me.owner));
    if (b.action === "link_new") {
      const token = CC.tokenFrom(crypto.getRandomValues(new Uint8Array(32)));
      const made = await call("studio_connect_new_named", { p_uid: me.uid, p_hash: await sha256(token), p_name: String(b.name || "My assistant").slice(0, 60), p_max: LINKS_A_DAY }) as Row | null;
      if (!made || made.error) return out(req, 429, { error: "limit" });
      return out(req, 200, { ...(await stateOf(me.uid, me.owner)), url: CC.linkUrl(URL0, token) });
    }
    if (b.action === "link_off") {
      if (typeof b.id === "string" && UUID.test(b.id)) {
        const ok = await call("studio_connect_off_id", { p_uid: me.uid, p_id: b.id });
        return out(req, 200, { ...(await stateOf(me.uid, me.owner)), ok: ok === true });
      }
      await call("studio_connect_off", { p_uid: me.uid }); return out(req, 200, { on: false });
    }
    if (b.action === "job_create") {
      const payload = CC.foodJobOf(b);
      if (!payload) return out(req, 400, { error: "bad_request" });
      /* No legacy link needed: an OAuth-approved assistant (or a link) picks the job up. Queueing is the person's own tap. */
      const made = await call("studio_job_create", { p_uid: me.uid, p_kind: "food_video", p_title: payload.title, p_payload: payload }) as Row | null;
      if (!made || made.error) return out(req, 429, { error: String(made?.error || "full") });
      return out(req, 200, { ok: true, id: made.id, waiting: made.waiting });
    }
    if (b.action === "jobs_pull") {
      const jobs = await jobsOf(me.uid);
      for (const j of jobs) {
        const files = Array.isArray(j.files) ? j.files as Row[] : [];
        for (const f of files) f.url = await signedDownload(String(f.path || ""));
      }
      return out(req, 200, { jobs });
    }
    if (b.action === "job_delete" || b.action === "job_posted") {
      if (typeof b.id !== "string" || !UUID.test(b.id)) return out(req, 400, { error: "bad_request" });
      const ok = await call("studio_job_set", { p_uid: me.uid, p_id: b.id, p_state: b.action === "job_delete" ? "deleted" : "posted", p_files: null });
      return out(req, 200, { ok: ok === true });
    }
    if (b.action === "queue_pull") return out(req, 200, { rows: await waitingOf(me.uid) });
    if (b.action === "queue_done") {
      if (typeof b.id !== "string" || !UUID.test(b.id)) return out(req, 400, { error: "bad_request" });
      return out(req, 200, { ok: (await call("studio_connect_queue_set", { p_uid: me.uid, p_id: b.id, p_state: "taken" })) === true });
    }
    return out(req, 400, { error: "bad_action" });
  } catch (_e) { return out(req, 503, { error: "try_again" }); }
}

Deno.serve(async (req) => {
  const d = CC.doorOf(new URL(req.url).pathname);
  if (d.door === "metadata") return metadata(req);
  if (d.door === "link") return link(req, d.token);
  if (d.door !== "app") return gone();
  /* Bare address, two doors: Studio page ({action:...}, person's session) vs OAuth assistant (MCP JSON-RPC, Bearer).
     MCP without a valid token gets the OAuth challenge; page without a session keeps the empty 404. */
  if (req.method === "OPTIONS") return app(req);
  if (req.method !== "POST") return req.headers.get("authorization") ? new Response(null, { status: 405, headers: { ...(CC.CORS as Record<string, string>), Allow: "POST, OPTIONS" } }) : challenge();
  const text = await take(req, CC.LIMITS.body);
  if (text == null) return new Response(JSON.stringify({ jsonrpc: "2.0", error: { code: CC.ERR.request, message: "Request too large" } }), { status: 413, headers: { ...(CC.CORS as Record<string, string>), ...JSON_H } });
  let b: Row = {}; try { const j = JSON.parse(text); if (j && typeof j === "object" && !Array.isArray(j)) b = j; } catch (_e) { /* not JSON */ }
  if (typeof b.action === "string") return app(req, text);
  if (!req.headers.get("authorization")) return challenge();
  return oauth(req, text);
});
