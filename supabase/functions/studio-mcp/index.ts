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
//   29 Dec 2026 (afternoon), "one Yes" (DECISIONS.md "29 Dec 2026: Connect your AI: one Yes, then for good"): an assistant no
//   longer needs a link pasted into it. It asks at the bare address, the person says Yes once in the Studio, and it is handed its
//   own token (a link row as above, sent as Authorization: Bearer). Open doors under the bare address, none of them with a secret:
//        GET  /connect                                  how any assistant connects, in plain words (also GET on the bare address)
//        GET  /.well-known/oauth-protected-resource     }  what the Model Context Protocol asks a remote server to say about
//        GET  /.well-known/oauth-authorization-server   }  itself (also as /.well-known/openid-configuration)
//        POST /register                                 an assistant's program names itself and where it may be sent back to
//        POST /pair {name, code?}                       the waiting way: -> device_code (+ user_code and a link when it had no code)
//        POST /ask                                      the browser way, called by the page studio/connect/: -> {poll, code}
//        POST /wait {poll}                              that page asks whether the person said Yes -> {state, code?}
//        POST /token                                    the assistant fetches its token once: after the Yes, never before
//   POST on the bare address with Authorization: Bearer <token> is the assistant's door too. No token or an unknown one -> 401
//   with WWW-Authenticate, which is how an assistant's program learns where to ask. The Studio page's door gained
//   ask_open, ask_claim {code}, ask_mine, ask_yes {id}, ask_no {id}. SQL: supabase/tx/studio_connect_yes_20261229.sql.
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
/* 29 Dec 2026: what the person sends WITH a job (their own photo, a photo of clothes): the Studio page puts each file at a signed
   address under <uid>/<job>/in/, and the assistant reads it through a link that works for an hour. Nobody else can reach the bucket. */
async function signedUpload(path: string): Promise<string> {
  const r = await fetch(URL0 + "/storage/v1/object/upload/sign/studio-assistant/" + path,
    { method: "POST", headers: { apikey: SRK, Authorization: "Bearer " + SRK, ...JSON_H }, body: "{}" });
  if (!r.ok) { await r.body?.cancel(); return ""; }
  const j = await r.json(); const rel = String(j?.url || "");
  return rel ? URL0 + "/storage/v1" + (rel.startsWith("/") ? rel : "/" + rel) : "";
}
const inputsOf = (job: Row): string[] => { const p = job?.payload as Row | null, l = p && Array.isArray(p.inputs) ? p.inputs as unknown[] : [];
  return l.map(String).filter((n) => CC.JOB_INPUTS.indexOf(n) >= 0).slice(0, CC.JOB_INPUTS.length); };
async function withInputs(uid: string, jobs: Row[]): Promise<Row[]> {
  for (const j of jobs) {
    if (j.state === "posted") continue;
    const out: Row[] = [];
    for (const name of inputsOf(j)) { const url = await signedDownload(uid + "/" + j.id + "/in/" + name); if (url) out.push({ name, url }); }
    if (out.length) j.inputs = out;
  }
  return jobs;
}
function storeOf(uid: string, owner: boolean) {
  return {
    studio: () => studioOf(uid, owner),
    queueList: () => waitingOf(uid),
    queueAdd: (body: unknown) => call("studio_connect_queue_add", { p_uid: uid, p_body: body, p_waiting: CC.LIMITS.waiting, p_day: CC.LIMITS.day }),
    queueRemove: async (id: string) => UUID.test(id) && (await call("studio_connect_queue_set", { p_uid: uid, p_id: id, p_state: "removed" })) === true,
    jobsList: async () => withInputs(uid, await jobsOf(uid)),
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
async function link(req: Request, token: string, bearer = false): Promise<Response> {
  const h = (bearer ? CC.CORS_OPEN : CC.CORS) as Record<string, string>;
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: h });      /* a browser asking first: answered before anything is looked up */
  if (!CC.originOk(req.headers.get("origin"))) return new Response(null, { status: 403, headers: h });
  let who: Row | null;
  try { who = await call("studio_connect_use", { p_hash: await sha256(token), p_max: CC.LIMITS.calls }) as Row | null; } catch (_e) { return new Response(null, { status: 503, headers: h }); }
  if (!who || typeof who.uid !== "string" || !UUID.test(who.uid)) return bearer ? ask401(true) : gone();
  if (req.method !== "POST") return new Response(null, { status: 405, headers: { ...h, Allow: "POST, OPTIONS" } });
  const text = await take(req, CC.LIMITS.body);
  if (text == null) return new Response(JSON.stringify({ jsonrpc: "2.0", error: { code: CC.ERR.request, message: "Request too large" } }), { status: 413, headers: { ...h, ...JSON_H } });
  const headers: Record<string, string> = {};
  for (const k of ["mcp-protocol-version", "mcp-method", "mcp-name"]) { const v = req.headers.get(k); if (v != null) headers[k] = v; }
  let r: { status: number; body?: unknown };
  try { r = await CC.rpc({ headers, text }, { rc: RC, store: storeOf(who.uid, who.owner === true), over: who.over === true }); } catch (_e) { return new Response(null, { status: 500, headers: h }); }
  return r.body === undefined ? new Response(null, { status: r.status, headers: h }) : new Response(JSON.stringify(r.body), { status: r.status, headers: { ...h, ...JSON_H } });
}

/* ---------------- one Yes: the open doors (no secret, no session) ---------------- */
const OPEN = CC.CORS_OPEN as Record<string, string>;
const openOut = (status: number, body: unknown, more: Record<string, string> = {}) => new Response(JSON.stringify(body), { status, headers: { ...OPEN, ...JSON_H, "Cache-Control": "no-store", ...more } });
/* "you are not connected": the header is how an assistant's program finds the way in */
const ask401 = (bad: boolean) => openOut(401, { error: bad ? "invalid_token" : "unauthorized", how_to_connect: CC.fnUrl(URL0) + "/connect" }, { "WWW-Authenticate": CC.WWW(URL0, bad) });
const rand = () => CC.tokenFrom(crypto.getRandomValues(new Uint8Array(32)));
async function s256(verifier: string): Promise<string> {
  return CC.tokenFrom(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(verifier))));
}
/* a small body as JSON or as a form (token requests are forms by the standard; assistants also send JSON) */
async function fields(req: Request): Promise<Row | null> {
  const text = await take(req, CC.ASK.regBody); if (text == null) return null;
  if (!text.trim()) return {};
  if ((req.headers.get("content-type") || "").includes("application/json") || text.trim()[0] === "{") {
    try { const j = JSON.parse(text); return j && typeof j === "object" && !Array.isArray(j) ? j as Row : null; } catch (_e) { return null; }
  }
  const out: Row = {}; try { for (const [k, v] of new URLSearchParams(text)) out[k] = v; } catch (_e) { return null; }
  return out;
}
const str = (v: unknown) => typeof v === "string" ? v : "";
async function open(req: Request, door: string): Promise<Response> {
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: OPEN });
  if (door === "help" || door === "wk-res" || door === "wk-as" || door === "jwks") {
    if (req.method !== "GET") return new Response(null, { status: 405, headers: { ...OPEN, Allow: "GET, OPTIONS" } });
    const body = door === "help" ? CC.helpDoc(URL0) : door === "wk-res" ? CC.resMeta(URL0) : door === "wk-as" ? CC.asMeta(URL0) : { keys: [] };
    return new Response(JSON.stringify(body), { status: 200, headers: { ...OPEN, ...JSON_H, "Cache-Control": "public, max-age=300" } });
  }
  if (req.method !== "POST") return new Response(null, { status: 405, headers: { ...OPEN, Allow: "POST, OPTIONS" } });
  const b = await fields(req); if (!b) return openOut(400, { error: "invalid_request" });
  try {
    if (door === "register") {
      const made = CC.registerOf(b); if (!made) return openOut(400, { error: "invalid_redirect_uri", error_description: "redirect_uris must be https addresses, http on localhost, or an app's own scheme" });
      return openOut(201, { ...made, client_id_issued_at: Math.floor(Date.now() / 1000) });
    }
    if (door === "pair") {
      const client = CC.clientOf(str(b.client_id)), name = CC.nameOf(str(b.name) || str(b.client_name) || (client ? client.name : ""));
      const poll = rand(), given = str(b.code) || str(b.user_code);
      if (given) {      /* the person made a code in the Studio and handed it over: only their Yes is missing */
        const code = CC.codeNorm(given);
        if (!code || (await call("studio_connect_ask_join", { p_code_hash: await sha256(code), p_poll_hash: await sha256(poll), p_name: name })) !== true)
          return openOut(400, { error: "invalid_code", error_description: "That code is unknown or older than ten minutes. Ask your person for a new one, or call /pair without a code." });
        return openOut(200, { device_code: poll, expires_in: CC.ASK.life, interval: CC.ASK.every, next: "Ask your person to go back to LOWiSPIKE and tap Yes. Then POST /token." });
      }
      const code = CC.codeFrom(crypto.getRandomValues(new Uint8Array(8)));
      const made = await call("studio_connect_ask_new", { p_kind: "device", p_code_hash: await sha256(code), p_poll_hash: await sha256(poll), p_name: name, p_oauth: null, p_max: CC.ASK.waitingMax }) as Row | null;
      if (!made || made.error) return openOut(429, { error: "slow_down" });
      return openOut(200, { device_code: poll, user_code: CC.codeShow(code), verification_uri: CC.PAGE, verification_uri_complete: CC.PAGE + "?code=" + CC.codeShow(code), expires_in: CC.ASK.life, interval: CC.ASK.every,
        next: "Show your person user_code and the link verification_uri_complete; ask them to open it and tap Yes. Then POST /token." });
    }
    if (door === "ask") {
      const a = CC.askOf(b) as Row; if (a.error) return openOut(400, { error: a.error });
      const poll = rand(), code = CC.codeFrom(crypto.getRandomValues(new Uint8Array(8)));
      const made = await call("studio_connect_ask_new", { p_kind: "oauth", p_code_hash: await sha256(code), p_poll_hash: await sha256(poll), p_name: a.name,
        p_oauth: { client_id: a.client_id, redirect_uri: a.redirect_uri, challenge: a.challenge, host: a.host }, p_max: CC.ASK.waitingMax }) as Row | null;
      if (!made || made.error) return openOut(429, { error: "slow_down" });
      return openOut(200, { poll, code: CC.codeShow(code), name: a.name, host: a.host, redirect_uri: a.redirect_uri, expires_in: CC.ASK.life, interval: CC.ASK.every });
    }
    if (door === "wait") {
      const poll = str(b.poll); if (!CC.tokenOk(poll)) return openOut(400, { error: "invalid_request" });
      const code = rand(), r = await call("studio_connect_ask_grant", { p_poll_hash: await sha256(poll), p_grant_hash: await sha256(code) }) as Row | null;
      const state = str(r?.state) || "gone";
      return openOut(200, state === "granted" ? { state, code, iss: CC.fnUrl(URL0) } : { state });
    }
    if (door === "token") {
      const grant = str(b.grant_type), token = rand(), minted = await sha256(token); let r: Row | null = null;      /* the token is new on every try and reaches the database as its hash only; it is handed out only when the database says ok */
      if (grant === "authorization_code") {
        const code = str(b.code), verifier = str(b.code_verifier);
        if (!CC.tokenOk(code) || !/^[A-Za-z0-9._~-]{43,128}$/.test(verifier)) return openOut(400, { error: "invalid_grant" });
        r = await call("studio_connect_ask_take", { p_kind: "oauth", p_hash: await sha256(code), p_challenge: await s256(verifier),
          p_redirect: str(b.redirect_uri) || null, p_client: str(b.client_id) || null, p_token_hash: minted }) as Row | null;
      } else if (grant === CC.DEVICE) {
        const poll = str(b.device_code); if (!CC.tokenOk(poll)) return openOut(400, { error: "invalid_grant" });
        r = await call("studio_connect_ask_take", { p_kind: "device", p_hash: await sha256(poll), p_challenge: null, p_redirect: null, p_client: null, p_token_hash: minted }) as Row | null;
      } else return openOut(400, { error: "unsupported_grant_type" });
      const state = str(r?.state);
      if (state === "ok") return openOut(200, { access_token: token, token_type: "Bearer", scope: "studio", mcp: CC.fnUrl(URL0), keep: "This key does not expire. Keep it and send it as Authorization: Bearer with every request." });
      if (state === "pending") return openOut(400, { error: "authorization_pending" });
      if (state === "denied") return openOut(400, { error: "access_denied", error_description: "The person said no." });
      if (state === "members") return openOut(400, { error: "access_denied", error_description: "This person's Studio membership is not active." });
      if (state === "limit") return openOut(400, { error: "access_denied", error_description: "Too many new connections today. Try again tomorrow." });
      return openOut(400, grant === CC.DEVICE ? { error: "expired_token" } : { error: "invalid_grant" });
    }
  } catch (_e) { return openOut(503, { error: "temporarily_unavailable" }); }
  return gone();
}
/* ---------------- the hand-off: an assistant with a pass (29 Dec 2026) ----------------
   The person tapped Send and pasted one address to their assistant. No sign-in and no second Yes: the pass is the Yes, for a few
   hours and for that person's jobs. GET shows everything in plain sentences; /done brings the finished file back (by its address:
   the server fetches it, or after a PUT to the signed address the page named); /key trades the pass once for a key that stays.
   /done and /key also answer GET, because some assistants can only open addresses. A preview robot only ever opens the page. */
const passOut = (status: number, body: unknown) => new Response(JSON.stringify(body, null, 1), { status, headers: { ...OPEN, ...JSON_H, "Cache-Control": "no-store", "X-Robots-Tag": "noindex" } });
/* a finished file by its address -> stored beside the job. "" when it worked, else why not (words an assistant can act on) */
/* where a name points: refused when any of its addresses is inside (connect-core ipInside). Where the runtime cannot look names
   up, the name rules of urlOk are what holds. */
async function nameOutside(u: string): Promise<boolean> {
  const D = (globalThis as Row).Deno as Row; if (!D || typeof D.resolveDns !== "function") return true;
  const host = new URL(u).hostname; let seen = 0;
  for (const kind of ["A", "AAAA"]) {
    try { const got = await (D.resolveDns as (h: string, k: string) => Promise<string[]>)(host, kind); for (const ip of got || []) { seen++; if (CC.ipInside(ip)) return false; } } catch (_e) { /* no record of this kind */ }
  }
  return seen > 0;
}
async function pullIn(src: string, dir: string, n: number, want: string): Promise<{ file?: Row; why?: string }> {
  /* every hop is checked BEFORE it is asked: the address itself, and where its name points (a redirect is never followed blindly) */
  const NOT = "That is not an https address of a file on the open internet."; let r: Response | null = null, at0 = src;
  const stop = AbortSignal.timeout(45000);
  for (let hop = 0; hop < 4; hop++) {
    if (!CC.urlOk(at0) || !(await nameOutside(at0))) return { why: NOT };
    try { r = await fetch(at0, { redirect: "manual", signal: stop, headers: { Accept: "video/mp4,image/*;q=0.9,*/*;q=0.5" } }); } catch (_e) { return { why: "That address did not answer." }; }
    const to = r.status >= 300 && r.status < 400 ? r.headers.get("location") : null; if (!to) break;
    await r.body?.cancel(); r = null; try { at0 = new URL(to, at0).href; } catch (_e) { return { why: NOT }; }
  }
  if (!r) return { why: "That address sends on and on. Give the address of the file itself." };
  if (!r.ok || !r.body) { await r.body?.cancel(); return { why: "That address did not give a file (it answered " + r.status + ")." }; }
  if (Number(r.headers.get("content-length") || 0) > CC.PASS.maxBytes) { await r.body.cancel(); return { why: "That file is larger than 60 MB. Send a smaller one." }; }
  const parts: Uint8Array[] = []; let size = 0; const rd = r.body.getReader();
  for (;;) { const { done, value } = await rd.read(); if (done) break; size += value.length; if (size > CC.PASS.maxBytes) { await rd.cancel(); return { why: "That file is larger than 60 MB. Send a smaller one." }; } parts.push(value); }
  const all = new Uint8Array(size); let at = 0; for (const c of parts) { all.set(c, at); at += c.length; }
  const what = CC.sniff(all) as Row | null;
  if (!what || what.kind !== want) return { why: want === "video" ? "That address does not hold an MP4 video (a web page about the video is not the video: give the address of the file itself)." : "That address does not hold a JPG, PNG or WEBP picture." };
  const name = (want === "video" ? "video" : "still-" + n) + "." + what.ext, path = dir + name;
  const up = await fetch(URL0 + "/storage/v1/object/studio-assistant/" + path, { method: "POST", headers: { apikey: SRK, Authorization: "Bearer " + SRK, "Content-Type": String(what.mime), "x-upsert": "true" }, body: all });
  if (!up.ok) { await up.body?.cancel(); return { why: "LOWiSPIKE could not keep the file. Try once more." }; }
  await up.body?.cancel();
  return { file: { path, kind: want, name } };
}
async function pass(req: Request, token: string, act: string): Promise<Response> {
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: OPEN });
  if (req.method !== "GET" && req.method !== "POST") return new Response(null, { status: 405, headers: { ...OPEN, Allow: "GET, POST, OPTIONS" } });
  let who: Row | null;
  try { who = await call("studio_connect_pass_use", { p_hash: await sha256(token), p_max: CC.PASS.calls }) as Row | null; } catch (_e) { return passOut(503, { error: "temporarily_unavailable", try: "Open the address again in a minute." }); }
  if (!who || typeof who.uid !== "string" || !UUID.test(who.uid))
    return passOut(404, { error: "link_too_old", say_to_your_person: "This LOWiSPIKE link is too old or was switched off. Please tap Send in LOWiSPIKE again and give me the new link." });
  if (who.over === true) return passOut(429, { error: "slow_down", try: "This link was opened very often. Ask your person for a new one." });
  const uid = who.uid as string, only = typeof who.job === "string" && UUID.test(who.job) ? who.job as string : "";
  const q = new URL(req.url).searchParams; let b: Row = {};
  if (req.method === "POST") { const f = await fields(req).catch(() => null); if (f) b = f; }
  const arg = (k: string) => str(b[k]) || q.get(k) || "";
  const list = (k: string) => { const v = b[k]; return (Array.isArray(v) ? v.map(String) : q.getAll(k).concat(typeof v === "string" ? [v] : [])).map((x) => x.trim()).filter(Boolean).slice(0, CC.PASS.files); };
  try {
    const mine = (await jobsOf(uid)).filter((j) => !only || j.id === only), open = mine.filter((j) => j.state === "queued" || j.state === "working");
    if (!act) {
      const jobs = await withInputs(uid, open.slice(0, 5));
      const items: Row[] = [];
      for (const j of jobs) { const it = CC.jobItem(j) as Row; it.put = await signedUpload(uid + "/" + j.id + "/video.mp4"); items.push(it); }
      return passOut(200, CC.passDoc(URL0, token, { minutes: who.minutes, keyed: who.keyed === true, jobs: items }));
    }
    if (act === "key") {
      if (who.keyed === true) return passOut(409, { error: "already_taken", note: "A key was already taken with this link. Use that one, or ask your person to tap Send again." });
      const key = rand(), r = await call("studio_connect_pass_key", { p_hash: await sha256(token), p_token_hash: await sha256(key), p_name: CC.nameOf(arg("name") || CC.HELPER.name) }) as Row | null;
      const state = str(r?.state);
      if (state === "ok") return passOut(200, { access_token: key, token_type: "Bearer", mcp: CC.fnUrl(URL0), how: CC.fnUrl(URL0) + "/connect", keep: "This key does not expire. Keep it for this person and send it as Authorization: Bearer with every request. They can switch you off in the app." });
      return passOut(state === "taken" ? 409 : 400, { error: state === "taken" ? "already_taken" : state === "limit" ? "too_many_today" : state === "members" ? "membership_ended" : "link_too_old" });
    }
    /* done: the finished file comes back */
    const id = arg("job") || (open.length === 1 ? str(open[0].id) : "");
    const job = mine.find((j) => j.id === id && j.state !== "posted");      /* a job that is ready still takes more files (stills after the video) */
    if (!job) return passOut(404, { error: "no_such_job", note: open.length ? "Name the job: job=<id>. The page lists the ids." : "No job is waiting behind this link any more (it was finished or deleted)." });
    const dir = uid + "/" + job.id + "/", files: Row[] = [], vids = list("video_url"), pics = list("image_url"), sent = list("uploaded");
    if (!vids.length && !pics.length && !sent.length) return passOut(400, { error: "nothing_sent", note: "Add video_url=<https address of the finished MP4> to this address." });
    await call("studio_job_set", { p_uid: uid, p_id: job.id, p_state: "working", p_files: null });
    for (const name of sent) {
      const clean = CC.fileNameOf(name, /\.mp4$/i.test(name) ? "video" : "image") as string;
      if (!clean || !(await objectExists(dir + clean))) return passOut(400, { error: "not_uploaded", note: "No file named " + name.slice(0, 60) + " arrived for this job. PUT it to put_to first." });
      files.push({ path: dir + clean, kind: /\.mp4$/i.test(clean) ? "video" : "image", name: clean });
    }
    for (const u of vids.slice(0, 1)) { const r = await pullIn(u, dir, 0, "video"); if (!r.file) return passOut(400, { error: "video_not_taken", note: r.why }); files.push(r.file); }
    let n = 0; for (const u of pics) { n++; const r = await pullIn(u, dir, n, "image"); if (!r.file) return passOut(400, { error: "picture_not_taken", note: r.why }); files.push(r.file); }
    const old = (Array.isArray(job.files) ? job.files as Row[] : []).filter((f) => !files.some((x) => x.path === f.path));
    if ((await call("studio_job_set", { p_uid: uid, p_id: job.id, p_state: "ready", p_files: old.concat(files).slice(0, CC.LIMITS.files) })) !== true) return passOut(500, { error: "not_kept", try: "Open the address once more." });
    return passOut(200, { ok: true, kept: files.map((f) => f.name), say_to_your_person: "Done. Your video is in LOWiSPIKE: open the app to watch, save or post it." });
  } catch (_e) { return passOut(503, { error: "temporarily_unavailable", try: "Open the address again in a minute." }); }
}

/* the bare address without a session: an assistant (or its program) that is not connected yet */
function bare(req: Request): Response {
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: OPEN });
  if (req.method === "GET" && !(req.headers.get("accept") || "").includes("text/event-stream"))
    return new Response(JSON.stringify(CC.helpDoc(URL0)), { status: 200, headers: { ...OPEN, ...JSON_H, "Cache-Control": "public, max-age=300" } });
  return ask401(false);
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
  const asks = await call("studio_connect_ask_mine", { p_uid: uid }).catch(() => []) as Row[];
  return { on: st?.on === true, since: st?.since || null, used: st?.used || null, waiting: Number(st?.waiting) || 0,
    links: Array.isArray(links) ? links : [], asks: Array.isArray(asks) ? asks : [], address: CC.fnUrl(URL0), saved: CC.cardsOf(studio, RC).length, own: CC.rawCards({ doc: studio.doc }).length, backed: !!studio.doc };
}
async function app(req: Request): Promise<Response> {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors(req) });
  if (req.method !== "POST") return out(req, 405, { error: "method" });
  const o = req.headers.get("origin") || ""; if (o && !ORIGINS.some((r) => r.test(o))) return out(req, 403, { error: "origin" });
  const text = await take(req, CC.LIMITS.appBody); if (text == null) return out(req, 413, { error: "too_large" });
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
      await call("studio_connect_off", { p_uid: me.uid }); await call("studio_connect_pass_end", { p_uid: me.uid }).catch(() => 0);      /* every assistant off: open passes end too */
      return out(req, 200, { on: false });
    }
    if (b.action === "ask_open") {      /* the person wants to connect an assistant: a code to hand over, good for ten minutes */
      const code = CC.codeFrom(crypto.getRandomValues(new Uint8Array(8)));
      const made = await call("studio_connect_ask_open", { p_uid: me.uid, p_code_hash: await sha256(code), p_max: CC.ASK.dayMax }) as Row | null;
      if (!made || made.error) return out(req, 429, { error: "limit" });
      return out(req, 200, { id: made.id, code: CC.codeShow(code), address: CC.fnUrl(URL0), expires_in: CC.ASK.life });
    }
    if (b.action === "ask_claim") {      /* the person typed the code their assistant showed them */
      const code = CC.codeNorm(b.code); if (!code) return out(req, 400, { error: "no_code" });
      const ask = await call("studio_connect_ask_claim", { p_uid: me.uid, p_code_hash: await sha256(code) }) as Row | null;
      return ask ? out(req, 200, { ask }) : out(req, 400, { error: "no_code" });
    }
    if (b.action === "ask_mine") return out(req, 200, { asks: await call("studio_connect_ask_mine", { p_uid: me.uid }) });
    if (b.action === "ask_yes" || b.action === "ask_no") {
      if (typeof b.id !== "string" || !UUID.test(b.id)) return out(req, 400, { error: "bad_request" });
      const ok = await call("studio_connect_ask_answer", { p_uid: me.uid, p_id: b.id, p_yes: b.action === "ask_yes" });
      return out(req, 200, { ok: ok === true, asks: await call("studio_connect_ask_mine", { p_uid: me.uid }) });
    }
    if (b.action === "job_create") {
      /* 29 Dec 2026: two kinds. talk_video (the "Make a video" room) also answers where the person's photos go. */
      const kind = b.kind === "talk_video" ? "talk_video" : "food_video";
      const payload = kind === "talk_video" ? CC.talkJobOf(b) : CC.foodJobOf(b);
      if (!payload) return out(req, 400, { error: "bad_request" });
      /* 29 Dec 2026, later: no "connect first". The job waits; the pass the person sends (pass_open) is how an assistant reaches it. */
      const made = await call("studio_job_create", { p_uid: me.uid, p_kind: kind, p_title: payload.title, p_payload: payload }) as Row | null;
      if (!made || made.error) return out(req, 429, { error: String(made?.error || "full") });
      const uploads: Row[] = [];
      if (typeof made.id === "string" && UUID.test(made.id))
        for (const name of inputsOf({ payload })) { const url = await signedUpload(me.uid + "/" + made.id + "/in/" + name); if (url) uploads.push({ name, url }); }
      return out(req, 200, { ok: true, id: made.id, waiting: made.waiting, uploads });
    }
    if (b.action === "pass_open") {      /* the person tapped Send: one address to paste to their assistant */
      const job = typeof b.job === "string" && UUID.test(b.job) ? b.job : null, token = rand();
      const made = await call("studio_connect_pass_open", { p_uid: me.uid, p_hash: await sha256(token), p_job: job, p_minutes: CC.PASS.minutes, p_max: CC.PASS.dayMax }) as Row | null;
      if (!made || made.error) return out(req, made?.error === "limit" ? 429 : made?.error === "members" ? 403 : 400, { error: made?.error === "members" ? "members_only" : String(made?.error || "fail") });
      return out(req, 200, { ok: true, url: CC.passUrl(URL0, token), minutes: made.minutes, job });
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
      const at = me.uid + "/" + b.id + "/", gone = CC.JOB_INPUTS.map((n: string) => at + "in/" + n);
      /* deleted means deleted: the finished video and its pictures leave the store too, not only the row (29 Dec 2026, evening) */
      if (b.action === "job_delete") for (const j of await jobsOf(me.uid)) if (j.id === b.id && Array.isArray(j.files)) for (const f of j.files as Row[]) { const p = String(f?.path || ""); if (p.startsWith(at)) gone.push(p); }
      const ok = await call("studio_job_set", { p_uid: me.uid, p_id: b.id, p_state: b.action === "job_delete" ? "deleted" : "posted", p_files: null });
      /* 29 Dec 2026: a job that is deleted or done no longer needs the person's own photos: they are taken out of the store */
      if (ok === true) try {
        const r = await fetch(URL0 + "/storage/v1/object/studio-assistant", { method: "DELETE", headers: { apikey: SRK, Authorization: "Bearer " + SRK, ...JSON_H },
          body: JSON.stringify({ prefixes: gone }) });
        await r.body?.cancel();
      } catch (_e) { /* the bucket is private either way */ }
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

Deno.serve((req) => {
  const d = CC.doorOf(new URL(req.url).pathname);
  if (d.door === "link") return link(req, d.token);
  if (d.door === "pass") return pass(req, d.token, d.act || "");
  if (d.door === "none") return Promise.resolve(gone());
  if (d.door !== "app") return open(req, d.door);
  /* the bare address: a browser asking first, an assistant with its token, the Studio page with a session, or nobody yet */
  if (req.method === "OPTIONS") return Promise.resolve(new Response(null, { status: 204, headers: OPEN }));
  const m = /^Bearer\s+(\S+)$/i.exec(req.headers.get("authorization") || "");
  if (!m) return Promise.resolve(bare(req));
  return CC.tokenOk(m[1]) ? link(req, m[1], true) : app(req);
});
