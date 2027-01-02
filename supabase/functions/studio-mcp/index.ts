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
import { local, okEndpoint, push, quiet, type Row as Phone } from "./push-logic.ts";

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
  return rows("studio_assistant_jobs?uid=eq." + uid + "&state=neq.deleted&select=id,created_at,kind,state,title,payload,files,progress,seen_at,started_at,preview_at,approved_at,approved_by,official_started_at,official_at,reports&order=created_at.desc&limit=40"); };
async function objectExists(path: string): Promise<boolean> {
  const dir = path.split("/").slice(0, -1).join("/"), name = path.split("/").pop();
  const r = await fetch(URL0 + "/storage/v1/object/list/studio-assistant",
    { method: "POST", headers: { apikey: SRK, Authorization: "Bearer " + SRK, ...JSON_H },
      body: JSON.stringify({ prefix: dir, search: name, limit: 10 }) });
  if (!r.ok) { await r.body?.cancel(); return false; }
  const j = await r.json();
  return Array.isArray(j) && j.some((o: Row) => o?.name === name);
}
/* the files that lie directly in one job's folder */
async function namesIn(dir: string): Promise<string[]> {
  const r = await fetch(URL0 + "/storage/v1/object/list/studio-assistant", { method: "POST", headers: { apikey: SRK, Authorization: "Bearer " + SRK, ...JSON_H }, body: JSON.stringify({ prefix: dir.replace(/\/$/, ""), limit: 100 }) }).catch(() => null);
  if (!r || !r.ok) { await r?.body?.cancel(); return []; }
  const j = await r.json(); return Array.isArray(j) ? j.filter((o: Row) => o?.id).map((o: Row) => String(o.name || "")).filter(Boolean) : [];
}
/* many at once: one request for a whole page of videos and pictures */
async function signedAll(paths: string[]): Promise<Record<string, string>> {
  const out: Record<string, string> = {}, want = Array.from(new Set(paths.filter(Boolean))).slice(0, 1000); if (!want.length) return out;
  const r = await fetch(URL0 + "/storage/v1/object/sign/studio-assistant", { method: "POST", headers: { apikey: SRK, Authorization: "Bearer " + SRK, ...JSON_H }, body: JSON.stringify({ expiresIn: 3600, paths: want }) });
  if (!r.ok) { await r.body?.cancel(); return out; }
  const j = await r.json(); for (const x of Array.isArray(j) ? j as Row[] : []) { const rel = String(x?.signedURL || ""); if (rel && !x.error) out[String(x.path || "")] = URL0 + "/storage/v1" + (rel.startsWith("/") ? rel : "/" + rel); }
  return out;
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
/* 29 Dec 2026 (evening): x-upsert is part of what gets signed. Without it the store gives no address for a name that is already there, so
   a better still-1.png or a second preview.mp4 could not be sent under its own name. */
async function signedUpload(path: string): Promise<string> {
  const r = await fetch(URL0 + "/storage/v1/object/upload/sign/studio-assistant/" + path,
    { method: "POST", headers: { apikey: SRK, Authorization: "Bearer " + SRK, ...JSON_H, "x-upsert": "true" }, body: "{}" });
  if (!r.ok) { await r.body?.cancel(); return ""; }
  const j = await r.json(); const rel = String(j?.url || "");
  return rel ? URL0 + "/storage/v1" + (rel.startsWith("/") ? rel : "/" + rel) : "";
}
/* a picture of the video a talking video goes by, when the job brought none: the copy LOWiSPIKE keeps of a TikTok's cover (the app's own
   function tiktok-meta makes it once and keeps it). "" when there is none; never waits long. */
async function coverOf(link: string): Promise<string> {
  const known = CC.pictureOf("", link) as string; if (known || !/^https:\/\/([a-z0-9-]+\.)*tiktok\.com\//i.test(link)) return known;
  try {
    const r = await fetch(URL0 + "/functions/v1/tiktok-meta", { method: "POST", signal: AbortSignal.timeout(9000), headers: { apikey: ANON, Authorization: "Bearer " + ANON, ...JSON_H }, body: JSON.stringify({ url: link }) });
    if (!r.ok) { await r.body?.cancel(); return ""; }
    const j = await r.json(); return CC.pictureOf(((j?.meta || {}) as Row).thumb, "") as string;
  } catch (_e) { return ""; }
}
/* is a video in the store whole, how long, how large? Only its first blocks and its index are read, never the whole file.
   film null: it could not be looked at just now (then it counts as it is). */
async function filmIn(path: string): Promise<{ size: number; film: Row | null }> {
  const B = 131072, have = new Map<number, Uint8Array>(); let size = 0, whole: Uint8Array | null = null;
  try {
    const url = await signedDownload(path); if (!url) return { size: 0, film: null };
    const block = async (i: number): Promise<Uint8Array> => {
      if (whole) return whole.subarray(i * B, i * B + B); const old = have.get(i); if (old) return old;
      const r = await fetch(url, { headers: { Range: "bytes=" + i * B + "-" + (i * B + B - 1) }, signal: AbortSignal.timeout(15000) });
      const total = Number(/\/(\d+)$/.exec(r.headers.get("content-range") || "")?.[1] || 0), all = r.status === 200;
      if (!r.ok || (all && Number(r.headers.get("content-length") || 0) > CC.PASS.maxBytes)) { await r.body?.cancel(); throw new Error("range"); }
      const b = new Uint8Array(await r.arrayBuffer()); if (all) { whole = b; size = b.length; return b.subarray(i * B, i * B + B); }
      if (total) size = total; have.set(i, b); return b;
    };
    const read = async (at: number, n: number): Promise<Uint8Array> => {
      const out = new Uint8Array(n); let got = 0;
      while (got < n) { const i = Math.floor((at + got) / B), b = await block(i), from = at + got - i * B, part = b.subarray(from, from + n - got); if (!part.length) throw new Error("short"); out.set(part, got); got += part.length; }
      return out;
    };
    await block(0); return { size, film: await CC.filmOf(size, read) as Row };
  } catch (_e) { return { size, film: null }; }
}
/* 30 Dec 2026 (DECISIONS.md "the finished video is the approved one, moving"): what an assistant needs to finish an approved video, as it
   really lies in the store: the preview with its length, every still, and a finished video that came back for a correction. */
async function approvedIn(uid: string, j: Row): Promise<Row> {
  const dir = uid + "/" + j.id + "/", l = (Array.isArray(j.files) ? j.files as Row[] : []).map((f) => ({ path: String(f?.path || ""), kind: String(f?.kind || ""), of: String(f?.of || "") })).filter((f) => f.path.startsWith(dir) && f.path.slice(dir.length).indexOf("/") < 0);
  const at = await signedAll(l.map((f) => f.path)), here = l.filter((f) => at[f.path]).map((f) => ({ ...f, name: f.path.slice(dir.length), url: at[f.path] }));
  const film = (of: string) => here.find((f) => f.kind === "video" && f.of === of) || here.find((f) => f.kind === "video" && f.name === of + ".mp4"), thin = (f: { name: string; url: string } | undefined) => f ? { name: f.name, url: f.url } : null;
  const pv = film("preview"), len = pv ? (await filmIn(pv.path)).film : null;
  const cl = CC.clipsOf(j).map((c: Row) => String(c.name)), ca = cl.length ? await signedAll(cl.map((n: string) => dir + n)) : {} as Record<string, string>, clips: Row = {}; for (const n of cl) if (ca[dir + n]) clips[n] = ca[dir + n];
  return { clips, stills: here.filter((f) => f.kind !== "video").map((f) => thin(f)), preview: thin(pv), official: thin(film("official")), seconds: len ? Math.round(Number(len.sec) || 0) : 0 };
}
const inputsOf = (job: Row): string[] => { const p = job?.payload as Row | null, l = p && Array.isArray(p.inputs) ? p.inputs as unknown[] : [];
  return l.map(String).filter((n) => CC.JOB_INPUTS.indexOf(n) >= 0).slice(0, CC.JOB_INPUTS.length); };
async function withInputs(uid: string, jobs: Row[]): Promise<Row[]> {
  const open = jobs.filter((j) => CC.DONE_STATES.indexOf(String(j.state)) < 0 || CC.reviewOf(j) || CC.editLive(j)); if (!open.length) return jobs;
  const me = await meRow(uid);
  for (const j of open) {
    const out: Row[] = [], p = (j.payload || {}) as Row;
    for (const name of inputsOf(j)) { const url = await signedDownload(uid + "/" + j.id + "/in/" + name); if (url) out.push({ name, url }); }
    /* 29 Dec 2026 (evening): what the reference video looks like, so nobody has to guess its place and framing */
    const like = (p.like && typeof p.like === "object" ? p.like : null) as Row | null;
    if (like && p.make !== "photo") {
      if (!like.picture) like.picture = await coverOf(String(like.link || ""));
      if (like.picture) out.push({ name: CC.refName(like.picture), url: like.picture });
    }
    /* the person's own photos and voice: pointed at, never copied, so what they delete is gone from here at once */
    j.me = me;
    /* 31 Dec 2026: with the close pictures of the scan and the character sheet: one request for all of them */
    if (p.make !== "photo" && !(CC.isAx(p) && p.mine !== true)) { const l = CC.meFiles(CC.meFor(me, p), p.me === false) as { as: string; name: string }[], at = await signedAll(l.map((f) => uid + "/me/" + f.name)); for (const f of l) { const url = at[uid + "/me/" + f.name]; if (url) out.push({ name: f.as, url }); } }
    /* night: the place it is filmed in, from the person's own photos of it */
    if (p.make !== "photo") { const l = CC.placeFiles(me, p) as { as: string; name: string }[], at = await signedAll(l.map((f) => uid + "/me/" + f.name)); for (const f of l) { const url = at[uid + "/me/" + f.name]; if (url) out.push({ name: f.as, url }); } }
    if (out.length) j.inputs = out;
    if (CC.isApproved(j) || CC.reviewOf(j) || CC.editLive(j)) j.approved = await approvedIn(uid, j);
  }
  return jobs;
}
/* ---------------- 29 Dec 2026 (late): the person in their own videos ----------------
   Their photos, the voice they chose and, with their yes, a sample of their own voice: one row (supabase/tx/studio_me_20261229.sql)
   and the files under <uid>/me/ in the private store. connect-core.js personOf / voiceOf say what an assistant is told about them. */
async function meRow(uid: string): Promise<Row> { const r = await call("studio_me", { p_uid: uid, p_patch: null }).catch(() => null); return r && typeof r === "object" ? r as Row : {}; }
async function dropFiles(paths: string[]): Promise<void> {
  if (!paths.length) return;
  try { const r = await fetch(URL0 + "/storage/v1/object/studio-assistant", { method: "DELETE", headers: { apikey: SRK, Authorization: "Bearer " + SRK, ...JSON_H }, body: JSON.stringify({ prefixes: paths }) }); await r.body?.cancel(); } catch (_e) { /* the store is private either way */ }
}
/* 31 Dec 2026: the finished character sheet moves from the errand to the person's own pictures, as a draft: it counts only after they said
   "That is me" (me_set sheet_ok). -> '' or one plain sentence for the assistant */
async function sheetIn(uid: string, from: string, notes: unknown): Promise<string> {
  const name = "sheet-" + rand8() + ".png", r = await fetch(URL0 + "/storage/v1/object/copy", { method: "POST", headers: { apikey: SRK, Authorization: "Bearer " + SRK, ...JSON_H }, body: JSON.stringify({ bucketId: "studio-assistant", sourceKey: from, destinationKey: uid + "/me/" + name }) }).catch(() => null);
  const ok = !!r && r.ok; await r?.body?.cancel(); if (!ok) return "The picture could not be taken over just now. Send the same answer again in a minute.";
  await draftIn(uid, name, notes); return "";
}
async function draftIn(uid: string, name: string, notes: unknown): Promise<void> {
  const old = (CC.meOf(await meRow(uid)) as Me).scan; await call("studio_me", { p_uid: uid, p_patch: { scan: { shots: old?.shots || [], sheet: old?.sheet || null, draft: { name, notes: CC.notesOf(notes) } } } });
  if (old?.draft) await dropFiles([uid + "/me/" + old.draft.name]);
}
/* what the page shows: the photos and the sample as links that work for an hour */
async function meState(uid: string): Promise<Row> {
  const raw = await meRow(uid), m = CC.meOf(raw) as Me;
  const at = await signedAll(m.photos.concat(m.sample ? [m.sample.name] : [], ...m.places.map((x) => x.photos), CC.scanNames(m) as string[]).map((n) => uid + "/me/" + n)), of = (n: string) => at[uid + "/me/" + n] || "";
  return { photos: m.photos.map((n) => ({ name: n, url: of(n) })).filter((x) => x.url), voice: { who: m.who, type: m.type }, sample: m.sample && of(m.sample.name) ? { name: m.sample.name, sec: m.sample.sec, url: of(m.sample.name) } : null,
    used: m.used ? { name: m.used.name, kind: m.used.kind, chosen: m.used.chosen, url: await heard(uid, m.used.path) } : null, place: m.place,
    places: m.places.map((x) => ({ id: x.id, kind: x.kind, style: x.style, photos: x.photos.map((n) => ({ name: n, url: of(n) })).filter((f) => f.url) })), offer: await offerFor(uid, m), talk: m.talk || null, axiom: (m as Me & { axiom?: Row }).axiom || null,
    scan: m.scan ? { shots: m.scan.shots.map((x) => ({ ...x, url: of(x.name) })).filter((x) => x.url), sheet: m.scan.sheet && of(m.scan.sheet.name) ? { ...m.scan.sheet, url: of(m.scan.sheet.name) } : null, draft: m.scan.draft && of(m.scan.draft.name) ? { ...m.scan.draft, url: of(m.scan.draft.name) } : null } : null };
}
type Voice = { name: string; id: string; about: string; path: string };
type Me = { photos: string[]; who: string; type: string; sample: { name: string; sec: number } | null; used: { name: string; id: string; kind: string; chosen: boolean; path: string } | null; place: string; places: { id: string; kind: string; style: string; photos: string[] }[]; offer: { list: Voice[]; more: boolean } | null; scan?: Scan | null; talk?: { text: string; sample: string } | null };
type Sheet = { name: string; notes: Row };
type Scan = { shots: { k: string; name: string }[]; sheet: Sheet | null; draft: Sheet | null };
/* a voice to listen to, as a link: only out of the person's own folder */
async function heard(uid: string, path: string): Promise<string> { return path && path.startsWith(uid + "/") && !path.includes("..") ? (await signedDownload(path)) || "" : ""; }
async function offerFor(uid: string, m: Me): Promise<Row | null> { return m.offer ? { more: m.offer.more, list: await Promise.all(m.offer.list.map(async (x) => ({ name: x.name, about: x.about, url: await heard(uid, x.path) }))) } : null; }
/* 29 Dec 2026, night: the assistant offers up to three of its voices, or says which one the person took in its chat. The sounds lie in
   the job's own folder and go with it. */
async function voicesIn(uid: string, job: Row, o: { list: Row[]; picked: string }): Promise<Row> {
  const m = CC.meOf(await meRow(uid)) as Me, dir = uid + "/" + job.id + "/", keep = (v: Voice, chosen: boolean) => ({ name: v.name, id: v.id, kind: "fitting", chosen, path: v.path, at: new Date().toISOString() });
  if (o.picked) {
    const all = (m.offer?.list || []), hit = all.find((v) => v.name.toLowerCase() === o.picked.toLowerCase() || (v.id && v.id === o.picked)) || (CC.meOf({ offer: { list: [{ name: o.picked }] } }) as Me).offer?.list[0]; if (!hit) return { error: "which_voice", note: "picked is the name of the voice the person took." };
    await call("studio_me", { p_uid: uid, p_patch: { used: keep(hit, true), offer: null } }); return { ok: true, note: "Kept: " + hit.name + ". Use it for this video and every later one." };
  }
  if (m.used?.chosen) return { ok: true, chosen: { name: m.used.name, id: m.used.id }, note: "They have chosen already: " + m.used.name + ". Use that one." };
  const list: Row[] = [];
  for (const x of o.list.slice(0, CC.PERS.offers)) {
    let path = ""; const up = CC.fileNameOf(String(x.uploaded || ""), "audio") as string;
    if (up && await objectExists(dir + up)) path = dir + up; else if (x.url) { const r = await pullIn(String(x.url), dir, "voice", "audio"); if (r.file) path = String(r.file.path); else return { error: "voice_not_taken", note: String(x.name || "This voice") + ": " + r.why }; }
    if (!path) return { error: "voice_not_taken", note: String(x.name || "This voice") + ": no sound arrived. Give the https address of a short MP3 (url=), or upload it first (put, then uploaded=)." };
    list.push({ name: x.name, id: x.id, about: x.about, path });
  }
  const offer = (CC.meOf({ offer: { list } }) as Me).offer; if (!offer) return { error: "which_voice", note: "Name each voice: name=, id=, about= and url= (the https address of a short MP3)." };
  await call("studio_me", { p_uid: uid, p_patch: { offer } });
  return { ok: true, offered: offer.list.map((v) => v.name), note: "The app plays them now. Go on with the pictures; where_it_stands says which one they took. Show them in your chat too." };
}
function storeOf(uid: string, owner: boolean) {
  return {
    studio: () => studioOf(uid, owner),
    queueList: () => waitingOf(uid),
    queueAdd: (body: unknown) => call("studio_connect_queue_add", { p_uid: uid, p_body: body, p_waiting: CC.LIMITS.waiting, p_day: CC.LIMITS.day }),
    queueRemove: async (id: string) => UUID.test(id) && (await call("studio_connect_queue_set", { p_uid: uid, p_id: id, p_state: "removed" })) === true,
    jobsList: async () => withInputs(uid, await jobsOf(uid)),
    uploadStart: async (jobId: string, filename: string, kind: string) => {
      const job = await jobOf(uid, jobId); if (!job || job.state === "posted" || (CC.editLive(job) && filename !== CC.EDIT.file)) return null;      /* a cut never takes the place of the finished video */
      const path = uid + "/" + jobId + "/" + filename, url = await signedUpload(path); if (!url) return null;
      await call("studio_job_seen", { p_uid: uid, p_id: jobId, p_pick: true });
      return { upload_url: url, path, kind };
    },
    jobNext: () => nextOf(uid, owner),
    work: (wait: number, wake: string) => workFor(uid, wait, wake),
    answer: (id: string, o: Row) => answerFor(uid, id, o),
    usage: (u: Row) => usageIn(uid, u),
    jobStatus: async (id: string, wait: number) => { const j = await waitFor(uid, id, wait); if (j && !j.me) j.me = await meRow(uid); if (j && (CC.isApproved(j) || CC.reviewOf(j) || CC.editLive(j))) { j.approved = await approvedIn(uid, j); if (CC.reviewOf(j)) await lookSet(uid, id, "seen"); else if (CC.editLive(j)) await editSet(uid, id, "seen"); } return j; },
    jobLook: async (id: string, what: string, o: Row) => UUID.test(id) ? lookIn(uid, id, what, o) : null,
    voices: async (id: string, o: { list: Row[]; picked: string }) => { const j = await jobOf(uid, id); return j && CC.OPEN_STATES.indexOf(String(j.state)) >= 0 ? voicesIn(uid, j, o) : null; },
    jobProgress: async (id: string, o: Row) => o.route && UUID.test(id) ? await jobOf(uid, id).then(async (j) => j ? { state: j.state, route: await routeIn(uid, j, "", o.route as Row) } : null) : UUID.test(id) ? stepOf(uid, id, { stage: String(o.stage), why: String(o.why || ""), left: o.left ?? null, done: o.done ?? null, of: o.of ?? null }) : Promise.resolve(null),
    deliver: async (jobId: string, o: Row) => {
      const job = await jobOf(uid, jobId); if (!job || job.state === "posted") return { error: "gone" };
      const prefix = uid + "/" + jobId + "/", files: Row[] = [];
      for (const f of (o.files as Row[] || []).slice(0, CC.LIMITS.files)) {
        const path = String(f?.path || ""), kind = f?.kind === "video" ? "video" : "image";
        if (!path.startsWith(prefix) || path.includes("..") || !(await objectExists(path))) return { error: "gone" };
        files.push({ path, kind, name: String(f?.name || path.split("/").pop() || "").slice(0, 80) });
      }
      return deliver(uid, job, { said: o.said, files, videos: o.video ? [String(o.video)] : [], images: (o.images as string[] || []).slice(0, CC.PASS.files), names: o.names as string[] || [], checked: o.checked, report: o.report as Row, part: (o.part || {}) as Row, edit: (o.edit || {}) as Row, plan: o.plan });
    },
  };
}

/* ---------------- 29 Dec 2026 (night): preview first, then the person's OK ----------------
   The steps and the clock live in the database (supabase/tx/studio_job_flow_20261229.sql); what an assistant is told lives in
   connect-core.ts (passDoc, nowOf). Here: one job, the wait for the tap, the files coming back, today's own video, the phone. */
/* a real picture of the app in the person's language (ai/app-en|de|es.webp): a new person's own page, no made-up numbers in it */
const appPicture = (lang: unknown) => "https://lowispike.com/ai/app-" + CC.langOf(lang) + ".webp";
async function jobOf(uid: string, id: string): Promise<Row | null> { return UUID.test(id) ? (await jobsOf(uid)).find((j) => j.id === id) || null : null; }
/* the state now; with `wait` it answers the moment the person approved, or after that many seconds. Being told "approved" starts the
   clock of the official video. */
async function waitFor(uid: string, id: string, wait: number): Promise<Row | null> {
  if (!UUID.test(id)) return null; const until = Date.now() + Math.max(0, Math.min(CC.PASS.hold, Math.round(wait) || 0)) * 1000;
  for (;;) {
    const seen = await call("studio_job_seen", { p_uid: uid, p_id: id, p_pick: false }) as Row | null; if (!seen) return null;
    if (seen.state === "approved") { await call("studio_job_seen", { p_uid: uid, p_id: id, p_pick: true }); await begun(uid, id); }
    if (seen.state !== "preview_ready" || Date.now() + 2500 > until) {
      const j = await jobOf(uid, id);
      /* 30 Dec 2026: they looked at the preview and want it different: this answer says what, so the work on it starts here */
      if (j && j.state === "queued" && CC.changeOf(j)) { await call("studio_job_seen", { p_uid: uid, p_id: id, p_pick: true }); j.state = "working"; }
      return j;
    }
    await new Promise((r) => setTimeout(r, 2500));
  }
}
/* "I am at this step", or "I cannot go on" with one sentence why (30 Dec 2026): then the person's phones are told, once for every stop */
/* 31 Dec 2026 (Emmanuel: "approved should have sent the app a notification at least, with minutes"): the first moment the assistant has the
   OK, one message to the person's phones, once for every OK. In the app the same words come up (jobs_news). */
async function begun(uid: string, id: string): Promise<void> {
  try {
    if (await call("studio_job_begun", { p_uid: uid, p_id: id }) !== true) return; const s = await usual();
    await toPhones(uid, (l) => ({ t: CC.t("ntBeg", l, { n: CC.HELPER.name }), b: CC.t("ntBegB", l, { t: CC.timeOf(s, l, true) }) }));
  } catch (_e) { /* the work goes on without a message */ }
}
const usual = async (): Promise<number> => Number(((await call("studio_job_expect", {}).catch(() => null)) as Row | null)?.official) || 900;
/* 31 Dec 2026, evening (DECISIONS.md "As few and as long clips as the tool can make"): what the assistant's video tool can do, told before the
   first clip. The app cuts the words by it; a tool that cannot let the words drive the picture stops the job before a second is used. */
const talkOf = async (uid: string): Promise<Row> => (await call("studio_talk_route", { p_uid: uid, p_set: null }).catch(() => null) || {}) as Row;
async function routeIn(uid: string, job: Row, u: string, said: Row): Promise<Row> {
  const ps = CC.partsNow(job) as Row | null; if (!ps || job.state !== "approved") return { error: "no_parts", note: "This is only for an approved talking video." };
  const talk = await talkOf(uid), x = CC.routeFrom({ ...job, talk }, said, talk) as Row;
  if (x.missing) return { error: "route_not_told", note: CC.routeAsk(x.missing) };
  if (x.error) return { error: String(x.error), note: "A part of this cut has passed already, so the length works. Keep the parts as they are." };
  if (x.silent) { await stepOf(uid, String(job.id), { stage: CC.STUCK, why: CC.ROUTELESS, left: null, done: null, of: null }); return { stopped: true, shown: "The app tells your person that your video tool cannot do this. Generate nothing and send nothing put together. Say it in this chat too, in one sentence. You find a way that can? Open the same address again with it." }; }
  if (x.route) { const r = await call("studio_job_route", { p_uid: uid, p_id: job.id, p_route: x.route }) as Row | null; if (!r || r.error) return { error: String(r?.error || "gone"), note: "Open the job once more." }; job.reports = { ...((job.reports || {}) as Row), route: r.route }; }
  const now = CC.partsNow(job) as Row; await stepOf(uid, String(job.id), { stage: "video", why: "", left: null, done: now.ok, of: now.of });
  return { note: CC.routeSay(CC.routeOf(job) || {}, now), parts: (CC.officialPart(u, CC.jobItem(job)) as Row).parts };
}
async function stepOf(uid: string, id: string, o: { stage: string; why: string; left: unknown; done: unknown; of: unknown }): Promise<Row | null> {
  const r = await call("studio_job_progress", { p_uid: uid, p_id: id, p_stage: o.stage, p_left: o.left, p_done: o.done, p_of: o.of, ...(o.stage === CC.STUCK ? { p_why: o.why || null } : {}) }) as Row | null;
  if (r?.state === "approved") await begun(uid, id);
  if (!r) { const e = await editSet(uid, id, "step", { step: o.stage === CC.STUCK || CC.EDIT.steps.indexOf(o.stage) >= 0 ? o.stage : "editing", why: o.stage === CC.STUCK ? o.why : "" }); return e && !e.error ? { state: e.state } : null; }      /* 1 Jan 2027: a finished video that is being cut */
  const cap = o.stage === CC.STUCK ? CC.capOf(o.why) as string : ""; if (cap && r) await call("studio_job_cap", { p_uid: uid, p_id: id, p_text: o.why }).catch(() => null); if (cap === "hour" && r) await call("studio_hour_cap", { p_uid: uid, p_left: Number(o.left) > 0 ? Math.round(Number(o.left)) : null }).catch(() => null);      /* 31 Dec 2026: a limit of its video tool, counted with its words; the hour's one is a break and rings nobody */
  const wk = cap === "week" && r ? await call("studio_week_cap", { p_uid: uid }).catch(() => null) as string | null : null; if (wk && r) r.room = wk;      /* 1 Jan 2027: the limit of seven days: the earliest moment room can come back */
  if (r?.tell === true && cap === "week") await toPhones(uid, (l) => ({ t: CC.t("gnNtW", l), b: CC.t("gnNtWB", l) })).catch(() => 0);
  else if (r?.tell === true && cap !== "hour") await toPhones(uid, (l) => ({ t: CC.t("ntStop", l), b: cap ? CC.t("gnNt", l, { m: CC.GEN }) : CC.t("ntStopB", l, { n: CC.HELPER.name }) })).catch(() => 0);
  return r;
}
/* 31 Dec 2026 (night): "Retry": the assistant looks at a finished video, tells the person in its chat what went wrong and, after the yes there,
   sends it back to be made again. Only after the person's own tap in the app (reports.look, a day). -> {ok, state, job?} or {error, note} */
async function lookSet(uid: string, id: string, what: string, redo: Row | null = null): Promise<Row | null> { return await call("studio_job_look", { p_uid: uid, p_id: id, p_what: what, p_redo: redo, p_max: CC.REDO.max }).catch(() => null) as Row | null; }
/* 1 Jan 2027: "Edit": the assistant cuts a finished video in its chat and sends the cut back; it stands beside the finished one and never
   takes its place. Only within a day after the person's own tap in the app (reports.edit). */
async function editSet(uid: string, id: string, what: string, set: Row | null = null): Promise<Row | null> { return await call("studio_job_edit", { p_uid: uid, p_id: id, p_what: what, p_set: set }).catch(() => null) as Row | null; }
async function editIn(uid: string, job: Row, dir: string, files: Row[], videos: string[], raw: Row): Promise<Row> {
  const was = Number((((job.reports || {}) as Row).official as Row | undefined)?.film) || 0; let f = files.find((x) => x.kind === "video"), sec = 0;
  if (!f && !videos.length) return { error: "which_video", why: "Send the cut video itself: " + CC.EDIT.file + "." };
  if (f) {
    if (String(f.path).split("/").pop() !== CC.EDIT.file) return { error: "wrong_name", why: "Name it " + CC.EDIT.file + ": the finished video stays as it is." };
    const x = await filmIn(String(f.path)), bad = CC.filmGate(job.payload, "edited", x.size, x.film, was) as Row | null; if (bad) return { error: bad.error, why: bad.note, bad }; sec = Number(x.film?.sec) || 0;
    const no = CC.editGate(raw, sec, was) as Row | null; if (no) return { error: no.error, why: no.note, bad: no };      /* every cut has a reason, watched, seen by the person (1 Jan 2027, evening) */
  } else {
    const r = await pullIn(videos[0], dir, "edited", "video", CC.EDIT.file, async (all) => { const m = await CC.filmOf(all.length, (at: number, n: number) => Promise.resolve(all.subarray(at, at + n))) as Row; sec = Number(m?.sec) || 0; return (CC.filmGate(job.payload, "edited", all.length, m, was) || CC.editGate(raw, sec, was)) as Row | null; });
    if (r.bad) return { error: r.bad.error, why: r.bad.note, bad: r.bad }; if (!r.file) return { error: "video_not_taken", why: r.why }; f = r.file;
  }
  const r = await editSet(uid, String(job.id), "put", { ...CC.editBack(raw), file: { path: f.path }, ...(sec ? { sec } : {}) }); if (!r || r.error) return { error: String(r?.error || "try_again"), why: "Send it once more." };
  await toPhones(uid, (l) => ({ t: CC.t("ntEd", l), b: CC.t("ntEdB", l) })).catch(() => 0);
  return { edited: true, state: r.state, now: "The cut is in the app, beside the finished video. They want something changed? Do it and send it again in the same way.", kept: [CC.EDIT.file], say: "It is in LOWiSPIKE, and your first version is still there too. Want something different? Tell me here." };
}
async function lookIn(uid: string, id: string, what: string, o: Row): Promise<Row> {
  const j = await jobOf(uid, id); if (!j || !CC.reviewOf(j)) return { error: "not_asked", note: j?.state === "approved" ? "It is being made again already: open the job and go on." : "Your person has not tapped Retry on this video in LOWiSPIKE (or it was more than a day ago). Ask them to tap it once more." };
  if (what === "fine") { const r = await lookSet(uid, id, "off"); return r && !r.error ? { ok: true, state: r.state } : { error: "try_again", note: "Open it once more." }; }
  const why = Array.isArray(o.why) ? o.why : String(o.why || "").split(/[\s,]+/), fix = CC.redoFrom({ why, note: o.note }) as Row | null;
  if (!fix) return { error: "what_was_wrong", note: "Say what was wrong: one or more of " + CC.REDO.why.join(", ") + ", and one sentence in your person's language." };
  const r = await lookSet(uid, id, "fix", { ...fix, need: CC.redoNeed(j, fix.why) });
  if (!r || r.error) return { error: String(r?.error || "try_again"), note: r?.error === "limit" ? "This video was made again " + CC.REDO.max + " times already. Your person starts a new one in LOWiSPIKE." : "Open it once more." };
  const now = (await jobOf(uid, id)) as Row; now.only = true; return { ok: true, state: r.state, job: (await withInputs(uid, [now]))[0] };
}
/* 31 Dec 2026 (late): the hour of a break is over: one message to the phones of everyone whose break has just ended. Only the database's own
   clock may ask (the same key as the tx cron); it answers with a number, never with who. */
async function hourTick(req: Request): Promise<Response> {
  const cfg = (await rows("tx_cfg?id=eq.1&select=tick"))[0] as Row | undefined;
  if (!cfg?.tick || req.headers.get("x-tick") !== cfg.tick) return out(req, 403, { error: "no" });
  const l = await call("studio_hour_due", {}) as unknown, who = Array.isArray(l) ? l.map(String) : [];
  for (const uid of who) await toPhones(uid, (g) => ({ t: CC.t("ntHour", g, { n: CC.HELPER.name }), b: CC.t("ntHourB", g, { n: CC.HELPER.name, h: CC.HOUR }) })).catch(() => 0);
  return out(req, 200, { ok: true, told: who.length });
}
/* the 3 viral scripts of a new job: the best of the swipe file this person's assistant can read, without the ones they already took */
async function wordsFor(uid: string, owner: boolean): Promise<{ scripts: Row[]; lang: string; jobs: Row[] }> {
  const [st, jobs] = await Promise.all([studioOf(uid, owner), jobsOf(uid)]), lang = String((CC.accountOf(st.doc, RC) as Row).language || "en");
  const used: string[] = [], shown: string[] = [];
  jobs.forEach((j, i) => {
    const rep = (j.reports || {}) as Row; for (const k of ["preview", "official", "final"]) { const s = (rep[k] as Row | undefined)?.script; if (typeof s === "string") used.push(s); }
    const l = ((j.payload || {}) as Row).scripts; if (i < 6 && Array.isArray(l)) for (const x of l as Row[]) shown.push(String(x?.id || ""));
  });
  let scripts = CC.scriptsFor(st, RC, { lang, used, shown }) as Row[]; if (scripts.length < CC.PICK.n) scripts = CC.scriptsFor(st, RC, { lang, shown }) as Row[];
  return { scripts, lang, jobs };
}
/* the week's video seconds of one person (studio_video_seconds_20261230.sql); more: they say that they have an upgrade, or not */
async function planRow(uid: string, more: boolean | null = null): Promise<Row> { return (await call("studio_video_plan", { p_uid: uid, p_more: more }).catch(() => null) || {}) as Row; }
/* what to work on now: an approved one first, then the oldest that waits. "Always approve" on and nothing open: today's video. */
async function nextOf(uid: string, owner: boolean): Promise<Row> {
  let jobs = await jobsOf(uid); const always = (await call("studio_assistant_always", { p_uid: uid, p_on: null })) === true;
  const pick = () => { const old = jobs.slice().reverse(); return old.find((j) => j.state === "approved") || old.find((j) => j.state === "queued" || j.state === "working") || null; };
  let job = pick();
  if (!job && always && !jobs.some((j) => CC.OPEN_STATES.indexOf(String(j.state)) >= 0)) {
    const w = await wordsFor(uid, owner), dish = CC.dailyDish(w.jobs, w.lang) as Row, payload = CC.foodJobOf({ title: dish.title, steps: dish.steps, place: CC.placeFor(await meRow(uid), "food_video"), loop: (await planRow(uid)).more === true ? 0 : CC.PLAN.sec }, { scripts: w.scripts, lang: w.lang, app: appPicture(w.lang) }) as Row | null;
    if (payload && w.scripts.length) { const made = await call("studio_job_create_daily", { p_uid: uid, p_title: payload.title, p_payload: CC.leanOf(payload) }) as Row | null; if (made?.id) { jobs = await jobsOf(uid); job = pick(); } }
  }
  if (job) { await call("studio_job_seen", { p_uid: uid, p_id: job.id, p_pick: true }); if (job.state === "approved") await begun(uid, String(job.id)); job = (await withInputs(uid, [job]))[0]; }
  return { job, always };
}
/* ---------------- 30 Dec 2026: the Studio's own small work ----------------
   DECISIONS.md "the Creator Studio has no AI of its own". The asks lie in public.studio_ai_asks (written by the Studio's functions,
   _shared/helper.ts); here the person's assistant takes them, one open request at a time, and brings the answers back. */
const nap = (ms: number) => new Promise((r) => setTimeout(r, ms));
async function workFor(uid: string, wait: number, wake = "", o: { send?: string; left?: () => boolean } = {}): Promise<Row> {
  if (!UUID.test(uid)) throw new Error("uid");
  /* its own incoming address: a real https name that does not point inside, as for every address the server opens */
  if (wake && CC.urlOk(wake) && (await nameOutside(wake))) await call("studio_ask_wake", { p_uid: uid, p_wake: wake }).catch(() => false);
  const until = Date.now() + Math.max(0, Math.min(CC.WORKS.holdMax, Math.round(wait) || 0)) * 1000; let first = true;
  /* a whole video that waits: told here too, with its own address, so nobody has to paste anything for it. One that was there already
     when this request came is told a little later (the assistant knows it from its last look), a new one at once. */
  const waits = () => rows("studio_assistant_jobs?uid=eq." + uid + "&state=in.(queued,approved)&select=id,title,state,official_started_at&order=created_at&limit=10").then((l) => l.find((j) => j.state === "approved" && !j.official_started_at) || l.find((j) => j.state === "queued") || null).catch(() => null);
  const came = Date.now(); let video = await waits(), had = !!video, turn = 0;
  for (;;) {
    if (!first && !video && ++turn % 3 === 0) { video = await waits(); had = false; }
    const left = Math.max(0, until - Date.now()), r = await call("studio_ask_next", { p_uid: uid, p_n: CC.WORKS.take, p_hold: Math.ceil(left / 1000), p_first: first }) as Row, l = Array.isArray(r.asks) ? r.asks as Row[] : [];
    first = false;
    if (l.length || left <= 0 || (video && (r.busy !== true || !had || Date.now() - came > 8000))) {
      if (video) { const p = await passFor(uid, String(video.id)).catch(() => null); video = { title: video.title, state: video.state, open: p?.made && !p.made.error ? CC.passUrl(URL0, p.token) : "" }; }
      const paths = l.flatMap((a) => { const f = ((a.body || {}) as Row).files; return Array.isArray(f) ? (f as Row[]).map((x) => String(x.path || "")).filter((x) => x.startsWith(uid + "/asks/") && !x.includes("..")) : []; });
      /* 31 Dec 2026: a character sheet is drawn from the person's scan. The photos are pointed at, never copied: a deleted one is not in it */
      for (const a of l) if (a.kind === "sheet") {
        const m = CC.meOf(await meRow(uid)) as Me, b = (a.body || {}) as Row, own = uid + "/me/", last = m.scan?.draft || m.scan?.sheet;
        const f = (CC.scanFiles({ scan: { shots: m.scan?.shots || [] } }) as { as: string; name: string }[]).map((x) => ({ path: own + x.name, mime: "image/jpeg", what: x.as + ": " + CC.SCAN.say[x.as.replace(".jpg", "")] }));
        if (b.prompt && last) f.push({ path: own + last.name, mime: "image/png", what: "the last sheet, the one that was wrong" });
        a.body = { ...b, prompt: CC.sheetSay(m, str(b.prompt)), files: f }; paths.push(...f.map((x) => x.path));
      }
      for (const a of l) if (a.kind === "talk") a.body = { ...(a.body || {}) as Row, prompt: CC.talkSay() };
      const at = paths.length ? await signedAll(paths) : {};
      for (const a of l) { const p = str((((a.body || {}) as Row).out as Row | undefined)?.path); if (p.startsWith(uid + "/asks/") && !p.includes("..")) at[p] = await signedUpload(p); }      /* a file it makes: where it puts it */
      return CC.workDoc(l, at, { busy: r.busy === true, video, send: o.send || "", usage: o.send ? o.send.replace(/answer$/, "usage") : CC.fnUrl(URL0) + "/usage" }) as Row;
    }
    if (o.left && o.left()) return CC.workDoc([], {}, { busy: true }) as Row;      /* nobody listens any more: nothing is handed to them */
    await nap(Math.min(left, r.busy === true ? 1200 : 2500));
    if (o.left && o.left()) return CC.workDoc([], {}, { busy: true }) as Row;
  }
}
/* -> {ok, note} or {error: one plain sentence the assistant can act on} */
async function answerFor(uid: string, id: string, o: { answer?: unknown; note?: string; why?: string }): Promise<Row> {
  if (!UUID.test(id)) return { error: "id is the id of one piece of work." };
  const a = await call("studio_ask_one", { p_uid: uid, p_id: id }) as Row | null;
  if (!a || !a.id) return { error: "No work has this id. Ask for work again." };
  if (a.state === "stopped") return { ok: true, note: "Your person stopped this one. Ask for work again." };
  if (a.state === "done") return { ok: true, note: "It is answered already. Ask for work again." };
  const given = o.answer !== undefined && o.answer !== null && o.answer !== ""; let clean: unknown = null;
  if (given) {
    const c = CC.answerOf(a.format, o.answer) as { answer?: unknown; error?: string }; if (c.error) return { error: "That answer does not fit: " + c.error + ". Send it again with the same id." };
    if (JSON.stringify(c.answer).length > 300_000) return { error: "That answer is too long." }; clean = c.answer;
    const made = str((a.out as Row | null)?.path); if (made && !(await signedDownload(made))) return { error: "The file is not there yet. PUT it at make_file.put_it_at first (ask for work again for a fresh address), then send this answer" };
  } else if (!o.why && !o.note) return { error: "Send answer, note or why." };
  if (given && a.kind === "sheet") { const e = await sheetIn(uid, str((a.out as Row | null)?.path), (clean as Row).notes); if (e) return { error: e }; }
  if (given && a.kind === "talk") {
    const t = CC.talkOf({ text: (clean as Row).sheet, sample: (clean as Row).sample }); if (!t) return { error: "The sheet is too short. Talk with your person first, then write it." };
    await call("studio_me", { p_uid: uid, p_patch: { talk: t } });
  }
  const r = await call("studio_ask_answer", { p_uid: uid, p_id: id, p_answer: clean, p_why: given ? null : CC.plainOf(o.why || "", CC.WORKS.why) || null, p_note: CC.plainOf(o.note || "", CC.WORKS.note) || "" });
  if (r === "gone") return { ok: true, note: "Your person stopped this one. Ask for work again." };
  if (!given && !o.why) return { ok: true, note: "Your person sees it. Go on." };
  await dropFiles((Array.isArray(a.files) ? a.files as Row[] : []).map((f) => String(f.path || "")).filter((x) => x.startsWith(uid + "/asks/") && !x.includes("..")));
  /* the page is closed: their phone says that it is there */
  if (given && r === "ok" && a.away === true && a.kind !== "listen") await toPhones(uid, (l) => ({ t: CC.t("ntAsk", l), b: CC.t("ntAskB", l, { x: String(a.title || "").slice(0, 80) }) })).catch(() => 0);
  return { ok: true, note: given ? "It is in the Studio. Ask for work again." : "Your person sees why. Ask for work again." };
}
/* 1 Jan 2027, night: clips made outside the Studio count too */
const usageIn = (uid: string, u: Row) => call("studio_usage_report", { p_uid: uid, p_clips: u.clips, p_days: u.days, p_full: u.full, p_tz: u.tz }) as Promise<Row>;
/* the two plain addresses of the same: /work and /answer, with the assistant's key or behind a pass */
async function workDoor(req: Request, uid: string, door: string, b: Row, send = ""): Promise<{ status: number; body: Row }> {
  const q = new URL(req.url).searchParams, arg = (k: string) => b[k] !== undefined ? b[k] : q.get(k) ?? undefined;
  if (door === "work") { const w = arg("wait"); return { status: 200, body: await workFor(uid, w === undefined ? 0 : Number(w) || 0, str(arg("wake")), { send, left: () => req.signal?.aborted === true }) }; }
  if (door === "usage") {
    const u = CC.usageOf({ ...b, clip: (Array.isArray(b.clip) ? b.clip : b.clip ? [b.clip] : []).concat(q.getAll("clip")), full: arg("full"), tz: arg("tz") }, Date.now()) as Row;
    return u.error ? { status: 400, body: { ok: false, note: u.error } } : { status: 200, body: CC.usageSays(await usageIn(uid, u)) as Row };
  }
  const r = await answerFor(uid, str(arg("id")), { answer: arg("answer"), note: str(arg("note")), why: str(arg("why")) });
  return { status: r.error ? 400 : 200, body: r.error ? { ok: false, note: r.error } : r };
}
async function keyDoor(req: Request, door: string): Promise<Response> {
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: OPEN });
  if (req.method !== "GET" && req.method !== "POST") return new Response(null, { status: 405, headers: { ...OPEN, Allow: "GET, POST, OPTIONS" } });
  const m = /^Bearer\s+(\S+)$/i.exec(req.headers.get("authorization") || ""); if (!m || !CC.tokenOk(m[1])) return ask401(!!m);
  if (!CC.originOk(req.headers.get("origin"))) return openOut(403, { error: "origin" });
  try {
    let w = await call("studio_connect_use", { p_hash: await sha256(m[1]), p_max: CC.LIMITS.calls }) as Row | null;
    if (!w && door === "usage") { const u = await call("studio_usage_key", { p_hash: await sha256(m[1]) }); if (u) w = { uid: u }; }      /* a key for this one thing */
    if (!w || typeof w.uid !== "string" || !UUID.test(w.uid)) return ask401(true);
    if (w.over === true) return openOut(429, { error: "slow_down" });
    const b = req.method === "POST" ? await fields(req, CC.LIMITS.body) : {}; if (!b) return openOut(400, { error: "invalid_request" });
    const r = await workDoor(req, w.uid, door, b); return openOut(r.status, r.body);
  } catch (_e) { return openOut(503, { error: "temporarily_unavailable" }); }
}
/* the page's side: one tap's asks and how the assistant stands. With `wait` it answers the moment something changed. */
async function askState(uid: string, ask: string, seen: string, wait: number): Promise<Row> {
  const until = Date.now() + Math.max(0, Math.min(20, Math.round(wait) || 0)) * 1000;
  for (;;) {
    const r = await call("studio_ask_state", { p_uid: uid, p_ask: ask, p_seen: true, p_full: false }) as Row, l = Array.isArray(r.asks) ? r.asks as Row[] : [], a = l[l.length - 1] || null, line = CC.lineOf(r.line, r.now) as Row;
    const o: Row = a ? { state: a.state, step: a.step, kind: a.kind, title: a.title, note: a.note || "", why: a.why || "", tries: a.tries, sec: Math.max(0, Math.round((Date.parse(String(a.done || r.now)) - Date.parse(String(a.created))) / 1000)), waits: a.picked ? 0 : Math.max(0, Math.round((Date.parse(String(r.now)) - Date.parse(String(a.created))) / 1000)), line } : { state: "none", line };
    o.key = [o.state, o.step || "", o.note || "", line.state].join("|");
    if (o.key !== seen || (o.state !== "queued" && o.state !== "working") || Date.now() + 1000 > until) return o;
    await nap(1000);
  }
}
/* files come back: by address (fetched here), or already in the store. Pictures may come one by one, before or after the video.
   -> {state, now, say, kept} or {error, why} */
/* 31 Dec 2026: single clips of the finished video (clip-7.mp4), kept with the job as they come: never taken for the video itself.
   null: no clips in it */
async function clipsIn(uid: string, job: Row, dir: string, ph: string, files: Row[], said: unknown, videos: string[], names: string[], part: Row = {}): Promise<Row | null> {
  const got = files.filter((f) => CC.CLIP.test(String(f.name || ""))), named = names.map((n) => CC.fileNameOf(n, "video") as string).filter((n) => CC.CLIP.test(n)), byUrl = videos.length > 0 && (String(said || "").toLowerCase() === "clip" || named.length > 0);
  if (!got.length && !byUrl) return String(said || "").toLowerCase() === "clip" ? { error: "which_clip", why: "Name each clip after its shot: clip-7.mp4." } : null;
  if (ph !== "official" || (job.state !== "approved" && job.state !== "official_ready")) return { error: "not_approved" };
  if (byUrl) for (const [i, u] of videos.slice(0, CC.GEN).entries()) { if (!named[i]) return { error: "which_clip", why: "Name each clip after its shot: name=clip-7.mp4 beside its video_url." }; const r = await pullIn(u, dir, "clip", "video", named[i]); if (!r.file) return { error: "video_not_taken", why: r.why }; got.push(r.file); }
  /* 31 Dec 2026 (DECISIONS.md "Every part of a talking video is checked by itself"): one part, what was seen in it, and what is measured here */
  const ps = CC.partsNow(job) as Row | null;
  if (ps) {
    const all = ps.list as Row[], f = got[0], k = Number((CC.CLIP.exec(String(f.name)) as RegExpExecArray)[1]), mine = all.find((x) => x.n === k);
    if (ps.told !== true) return { error: "route_not_told", why: CC.routeAsk(["tool", "longest", "speaks"]), bad: { error: "route_not_told", note: CC.routeAsk(["tool", "longest", "speaks"]) } };
    if (got.length > 1) return { error: "one_part", why: "One part at a time, each with its own check." };
    if (!mine) return { error: "which_clip", why: "This video has " + ps.of + " parts: clip-1.mp4 to clip-" + ps.of + ".mp4. Open the job: \"parts\" says which words belong to which." };
    const x = await filmIn(String(f.path)), bad = CC.filmGate(job.payload, "video", x.size, x.film) as Row | null; if (bad) return { error: bad.error, why: bad.note, bad };
    const c = CC.partCheckOf(part, x.film) as Row; if (c.missing) return { error: "part_not_checked", why: CC.partAsk(c.missing), bad: { error: "part_not_checked", note: CC.partAsk(c.missing), missing: c.missing } };
    if (c.ok === true) { const r = await call("studio_job_clip", { p_uid: uid, p_id: job.id, p_n: k, p_name: f.name, p_sec: Number(x.film?.sec) || 0, p_of: ps.of }) as Row | null; if (!r || r.error) return { error: String(r?.error || "gone"), why: "Open the job once more." }; }
    const w = await call("studio_job_check", { p_uid: uid, p_id: job.id, p_n: k, p_check: c, p_of: ps.of }) as Row | null; if (!w || w.error) return { error: String(w?.error || "gone"), why: "Open the job once more." };
    if (c.ok !== true) await call("studio_clip_seen", { p_uid: uid, p_job: job.id, p_n: k, p_sec: Number(x.film?.sec) || 0 }).catch(() => null);      /* it did not fit, but it was made: it counts in the hour and in the week */
    const rt = CC.routeOf(job) as Row | null, say = CC.partSay(c, { n: k, tries: w.tries, long: !!rt && rt.test === true && ps.ok === 0 && Number(rt.max) > CC.PART.proven }, ps.of) as string;
    if (c.ok === true && rt) { const l = CC.learnt({ ...job, talk: await talkOf(uid) }, k, x.film?.sec) as Row | null; if (l) await call("studio_talk_route", { p_uid: uid, p_set: l }).catch(() => null); }      /* how long one clip can really be, for the next video */
    if (c.ok !== true) return { error: "part_does_not_fit", why: say, bad: { error: "part_does_not_fit", part: k, tries: w.tries, tries_at_most: CC.PART.tries, note: say } };
    const open1 = all.filter((y) => y.n !== k && y.ok !== true);
    return { state: job.state, now: CC.nowOf(job), kept: [f.name], clips_here: ps.of as number - open1.length, clips_needed: ps.of, say: say + (open1.length ? " Next: part " + open1[0].n + "." : " Every part has passed: join them whole and send official.mp4."), ...(open1.length ? { next_part: { part: open1[0].n, say: open1[0].say } } : {}) };
  }
  let n = 0; const p = (job.payload || {}) as Row, sh = (CC.fullOf(p, null) as Row).shots, of = Array.isArray(sh) && !(Number(p.loop) > 0) ? sh.length : null;
  for (const f of got) {
    const x = await filmIn(String(f.path)), bad = CC.filmGate(job.payload, "video", x.size, x.film) as Row | null; if (bad) return { error: bad.error, why: bad.note, bad };
    const r = await call("studio_job_clip", { p_uid: uid, p_id: job.id, p_n: Number((CC.CLIP.exec(String(f.name)) as RegExpExecArray)[1]), p_name: f.name, p_sec: Number(x.film?.sec) || 0, p_of: of }) as Row | null;
    if (!r || r.error) return { error: r?.error === "bad" ? "which_clip" : String(r?.error || "gone"), why: "Name each clip after its shot: clip-7.mp4." }; n = Number(r.here) || n;
  }
  return { state: job.state, now: CC.nowOf(job), kept: got.map((f) => f.name), clips_here: n, ...(of ? { clips_needed: of } : {}), say: "Clip kept: your person sees it in LOWiSPIKE. Nothing that is here has to be made again." };
}
/* 1 Jan 2027: a new overnight video. No engine, no job; the figure and the world are the ones in the person's account, never the ones of the call */
async function axNew(uid: string, b: Row): Promise<[number, Row]> {
  if (!CC.AX.pack) return [409, { error: "not_ready" }];
  const m = await meRow(uid) as Row, payload = CC.axJobOf(b, { look: m.axiom, me: m, more: (await planRow(uid)).more === true }) as Row | null; if (!payload) return [400, { error: "bad_request" }];
  const made = await call("studio_job_create", { p_uid: uid, p_kind: CC.AX.kind, p_title: payload.title, p_payload: CC.leanOf(payload) }) as Row | null;
  return !made || made.error ? [429, { error: String(made?.error || "full") }] : [200, { ok: true, id: made.id, waiting: made.waiting, uploads: [] }];
}
/* 1 Jan 2027 (DECISIONS.md "The overnight 3D video"): the preview of a video made of code. It is single pictures and a plan with the numbers the
   assistant's machine measured; connect-core.js axGate says what is missing. Nothing is rendered before the person's tap. */
async function axIn(uid: string, job: Row, files: Row[], o: { images: string[]; names?: string[]; checked?: unknown; report: Row; plan?: unknown }): Promise<Row> {
  const dir = uid + "/" + job.id + "/", name = (i: number) => CC.fileNameOf((o.names || [])[i] || "", "image") as string, pics = files.filter((f) => f.kind !== "video");
  for (const [i, u] of o.images.entries()) { const r = await pullIn(u, dir, "still", "image", name(i)); if (!r.file) return { error: "picture_not_taken", why: r.why }; pics.push(r.file); }
  const here = (Array.isArray(job.files) ? job.files as Row[] : []).concat(pics).filter((f) => f.kind !== "video").map((f) => String(f.name || String(f.path || "").split("/").pop() || ""));
  const gate = CC.axGate(job.payload, here, o.checked, o.plan) as Row | null, ph = gate ? "still" : "preview", rep = gate ? {} : { ...(o.report || {}), need: 0, ax: CC.axPlan(o.plan) };
  const r = await call("studio_job_deliver", { p_uid: uid, p_id: job.id, p_phase: ph, p_files: pics, p_report: rep }) as Row | null; if (!r || r.error) return { error: String(r?.error || "gone") };
  if (gate) return { error: "not_checked", why: gate.say, gate, kept: pics.map((f) => f.name) };
  await tellPhones(uid, job, "preview", Number(r.sec) || 0, o.report || {}, false).catch(() => 0);
  return { state: r.state, now: CC.nowOf({ ...job, state: r.state }), kept: pics.map((f) => f.name), say: "The pictures are in LOWiSPIKE. Open the app and tap Render overnight, then I go on by myself." };
}
async function deliver(uid: string, job: Row, o: { said?: unknown; files: Row[]; videos: string[]; images: string[]; names?: string[]; checked?: unknown; report: Row; part?: Row; edit?: Row; plan?: unknown }): Promise<Row> {
  const dir = uid + "/" + job.id + "/", ph = CC.phaseOf(job, o.said) as string, files = o.files.slice();
  if (!files.length && !o.videos.length && !o.images.length && !(o.plan && CC.isAx(job.payload) && ph === "preview")) return { error: "nothing" };      /* the plan alone counts: its pictures are here already */
  if (CC.editLive(job)) return await editIn(uid, job, dir, files, o.videos, o.edit || {});      /* whatever it is called: the finished video is never replaced by its cut */
  if (String(o.said || "").toLowerCase() === "edited") return { error: "not_asked", why: "Your person has not tapped Edit on this video in LOWiSPIKE (or it was more than a day ago). Ask them to tap it once more." };
  const cut = await clipsIn(uid, job, dir, ph, files, o.said, o.videos, o.names || [], o.part || {}); if (cut) return cut;
  if (CC.isAx(job.payload) && ph === "preview" && (o.plan || o.videos.length || files.some((f) => f.kind === "video"))) return await axIn(uid, job, files, o);      /* 1 Jan 2027: pictures and a plan, never a video */
  const film = o.videos.length > 0 || files.some((f) => f.kind === "video"); let long = 0;      /* long: how many seconds the video really has */
  if (film && ph === "official" && job.state !== "approved" && job.state !== "official_ready") return { error: "not_approved" };
  /* 31 Dec 2026: no finished talking video before every part of it has passed its own check */
  const sum = film && ph === "official" ? CC.partsNow(job) as Row | null : null, whole = sum ? CC.partSum(job) as number : 0;
  if (sum && sum.ok !== sum.of) { const need = (sum.list as Row[]).filter((x) => x.ok !== true).map((x) => x.n), note = "Not taken yet: " + sum.ok + " of " + sum.of + " parts have passed. Missing: part " + need.join(", ") + ". Send each part by itself with its check first; the job's page says how (\"parts\"). A finished video put together from parts nobody checked is not wanted. Your video tool cannot make picture and speech together? Say so with stage=stuck."; return { error: "parts_not_checked", why: note, bad: { error: "parts_not_checked", note, missing_parts: need, passed: sum.ok, parts: sum.of } }; }
  /* 29 Dec 2026 (late): a preview nobody looked at does not come in. The single pictures that came with it are kept, so nothing has
     to be sent twice; the answer says what is missing (connect-core.js gateOf). */
  const named = (i: number) => CC.fileNameOf((o.names || [])[i] || "", "image") as string;
  let gate: Row | null = null;
  /* 2 Jan 2027: they tapped "This is wrong" while it was being made, and whoever made it has not read why yet: this one is not the answer */
  if (film && ph === "preview" && job.state === "queued" && CC.changeOf(job)) { const note = "Not taken: your person said in the app what is wrong before this preview came. Open the job's page again, read \"change\", then make it new."; return { error: "changed", why: note, bad: { error: "changed", note } }; }
  if (film && ph === "preview") {
    const here = (Array.isArray(job.files) ? job.files as Row[] : []).concat(files).filter((f) => f.kind !== "video").map((f) => String(f.name || String(f.path || "").split("/").pop() || ""));
    gate = CC.gateOf(job.payload, await meRow(uid), here.concat(o.images.map((u, i) => named(i) || "still-" + u)), o.checked, "preview", o.report || {}) as Row | null;      /* 30 Dec 2026: and its spoken words */
  }
  if (film && ph === "official") gate = CC.gateOf(job.payload, null, [], o.checked, "official") as Row | null;      /* night: a finished talking video whose speech was made in it; 30 Dec 2026: a food video that is the approved one */
  let looked: Row = {}; if (sum && !gate) { const w = CC.wholeCheckOf(o.part, whole) as Row; if (w.ok !== true) return { error: "official_not_in_sync", why: w.note, bad: { error: w.missing ? "official_not_looked_at" : "official_not_in_sync", note: w.note } }; looked = { sync: w.sync }; }      /* 31 Dec 2026: the joined one too: start, middle and end */
  /* 2 Jan 2027: a finished vlog of a day moves. A film of pictures came in as the finished one, because nobody had asked for its clips */
  if (film && ph === "official" && CC.isDay(job.payload)) {
    const open2 = CC.dayClips(job) as number[], note = "Not taken yet: every meal needs its own MOVING clip, before and after. Missing here: " + open2.map((n) => "clip-" + n + ".mp4").join(", ") + ". Send each clip first (the job's page says how: \"clips\"), then the film our program makes of them. A film of still pictures is the preview, not the video.";
    if (open2.length) return { error: "clips_missing", why: note, bad: { error: "clips_missing", note, missing_clips: open2 } }; looked = { cut: 1 };
  }
  if (gate) { const pics = files.filter((f) => f.kind !== "video"); if (!pics.length && !o.images.length) return { error: "not_checked", why: gate.say, gate }; files.splice(0, files.length, ...pics); }
  if (film && !gate) for (const f of files) if (f.kind === "video") { const x = await filmIn(String(f.path)); long = Number(x.film?.sec) || long; const bad = x.size ? CC.filmGate(job.payload, ph, x.size, x.film, whole) as Row | null : null; if (bad) return { error: bad.error, why: bad.note, bad }; }
  if (film && !gate) await call("studio_job_progress", { p_uid: uid, p_id: job.id, p_stage: "uploading", p_left: null, p_done: null, p_of: null });
  if (!gate) for (const u of o.videos.slice(0, 1)) {
    const r = await pullIn(u, dir, ph === "final" ? "video" : ph, "video", "", async (all) => { const m = await CC.filmOf(all.length, (at: number, n: number) => Promise.resolve(all.subarray(at, at + n))) as Row; long = Number(m?.sec) || long; return CC.filmGate(job.payload, ph, all.length, m, whole) as Row | null; });
    if (r.bad) return { error: r.bad.error, why: r.bad.note, bad: r.bad }; if (!r.file) return { error: "video_not_taken", why: r.why }; files.push(r.file);
  }
  for (const [i, u] of o.images.entries()) { const r = await pullIn(u, dir, "still", "image", named(i)); if (!r.file) return { error: "picture_not_taken", why: r.why }; files.push(r.file); }
  if (gate) {
    await call("studio_job_deliver", { p_uid: uid, p_id: job.id, p_phase: "still", p_files: files, p_report: {} });
    return { error: "not_checked", why: gate.say, gate, kept: files.map((f) => f.name) };
  }
  if (film) for (const f of files) if (f.kind === "video") f.of = ph;
  /* a single photo is the finished thing itself; for a video, pictures alone move nothing on */
  const phase = film || (ph === "final" && ((job.payload || {}) as Row).make === "photo") ? ph : "still";
  /* 30 Dec 2026: the length is measured here, never taken from the assistant; need: the video seconds the finished one will use */
  const meas: Row = phase === "still" || !long ? {} : { film: long }; if (phase === "preview") meas.need = (CC.needOf({ payload: job.payload, reports: { preview: meas } }) as Row).need;
  const was = ((job.reports || {}) as Row).preview as Row | undefined, same: Row = phase === "official" && was?.voice && !(o.report || {}).voice && !CC.isMute(job.payload) ? { voice: was.voice, voice_kind: was.voice_kind || "fitting" } : {};      /* 31 Dec 2026: the approved voice needs no second telling */
  const r = await call("studio_job_deliver", { p_uid: uid, p_id: job.id, p_phase: phase, p_files: files, p_report: { ...same, ...(o.report || {}), ...meas, ...looked } }) as Row | null;
  if (!r || r.error) return { error: String(r?.error || "gone") };
  /* the voice of this video is the voice of the next one */
  const rep = (o.report || {}) as Row;
  if (phase !== "still" && rep.voice && !(CC.meOf(await meRow(uid)) as Me).used?.chosen) await call("studio_me", { p_uid: uid, p_patch: { used: { name: rep.voice, id: rep.voice_id || "", kind: rep.voice_kind || "fitting", at: new Date().toISOString() } } }).catch(() => null);
  const next = { ...job, state: r.state }, done = r.state === "ready" || r.state === "official_ready";
  if (phase !== "still") await tellPhones(uid, job, phase, Number(r.sec) || 0, o.report || {}, r.always === true).catch(() => 0);
  return { state: r.state, now: CC.nowOf(next), kept: files.map((f) => f.name),
    say: phase === "still" ? "Kept. They are in the app beside the video." : done ? "Done. Your video is in LOWiSPIKE: open the app to watch, save or post it."
      : r.state === "approved" ? "Your preview is in LOWiSPIKE. You always approve, so I am making the finished video now." : "Your free preview is in LOWiSPIKE. Open the app and tap Approve, then I make the finished video." };
}
/* "Your video is ready", on phones that have notifications on: once a step, never in the person's quiet hours (the app shows it
   anyway when it is opened). With "Always approve" on only the finished video is told. */
async function tellPhones(uid: string, job: Row, phase: string, sec: number, report: Row, always: boolean): Promise<void> {
  if ((phase === "preview" && always) || ((job.reports || {}) as Row)[phase]) return;      /* told already: the same video sent once more */
  await toPhones(uid, (l) => ({ t: CC.t(phase === "preview" ? "ntPrev" : "ntOff", l), b: CC.t("ntTook", l, { t: CC.timeOf(sec, l) }) + " · " + (CC.costOf({ ...report, sec }, phase, l) as { line: string }).line }));
}
async function toPhones(uid: string, say: (l: string) => { t: string; b: string }): Promise<void> {
  const env = Deno.env, jwk = env.get("N1_VAPID_JWK"), pub = env.get("N1_VAPID_PUB"); if (!jwk || !pub) return;
  const now = Date.now(), phones = await rows("n1_push?uid=eq." + uid + "&enabled=eq.true&select=endpoint,p256dh,auth,lang,tz,tzo,qs,qe&limit=10");
  for (const p of phones as unknown as Phone[]) {
    if (!okEndpoint(p.endpoint) || quiet(local(now, p.tz, p.tzo).h, p.qs ?? 22, p.qe ?? 7)) continue;
    const l = CC.langOf(p.lang);
    try { await push(p, { ...say(l), q: "studio", tag: "lowi-video", l }, 6 * 3600, JSON.parse(jwk), pub, "https://therealetm.github.io/lowispike/", "high"); } catch (_e) { /* the next phone */ }
  }
}

/* ---------------- shared ---------------- */
async function sha256(text: string): Promise<string> {
  const d = new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text)));
  return Array.from(d).map((b) => b.toString(16).padStart(2, "0")).join("");
}
async function jobToken(uid: string, job: string, n: number): Promise<string> {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(SRK), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return CC.tokenFrom(new Uint8Array(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode("studio pass:" + uid.toLowerCase() + ":" + job.toLowerCase() + ":" + n))));
}
/* 29 Dec 2026 (evening): the same job has the same address, every time it is asked for: the assistant that has it once needs no other.
   It is worked out from the job with the server's own secret, never stored. Only an address that ended (switched off, or older than
   its seven days) is followed by the next one. Without a job: a fresh address that connects. */
async function passFor(uid: string, job: string | null): Promise<{ token: string; made: Row | null }> {
  let token = "", made: Row | null = null;
  for (let n = 0; n < 6; n++) {
    token = job ? await jobToken(uid, job, n) : rand();
    made = await call("studio_connect_pass_open", { p_uid: uid, p_hash: await sha256(token), p_job: job, p_minutes: CC.PASS.minutes, p_max: CC.PASS.dayMax }) as Row | null;
    if (made?.error !== "ended") break;
  }
  return { token, made };
}
async function sha256Of(bytes: Uint8Array): Promise<string> { const d = new Uint8Array(await crypto.subtle.digest("SHA-256", bytes as BufferSource)); return Array.from(d).map((b) => b.toString(16).padStart(2, "0")).join(""); }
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
const rand8 = () => Array.from(crypto.getRandomValues(new Uint8Array(4))).map((x) => x.toString(16).padStart(2, "0")).join("");
async function s256(verifier: string): Promise<string> {
  return CC.tokenFrom(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(verifier))));
}
/* a small body as JSON or as a form (token requests are forms by the standard; assistants also send JSON) */
async function fields(req: Request, max = CC.ASK.regBody): Promise<Row | null> {
  const text = await take(req, max); if (text == null) return null;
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
  /* 29 Dec 2026 (night): the sign-in address on this very host (some assistants accept no other). It only hands on to the page where
     the person says Yes, with the request untouched. */
  if (door === "authorize") {
    if (req.method !== "GET" && req.method !== "HEAD") return new Response(null, { status: 405, headers: { ...OPEN, Allow: "GET, HEAD, OPTIONS" } });
    const q = new URL(req.url).searchParams;
    return new Response(null, { status: 302, headers: { ...OPEN, Location: CC.authorizeTo((k: string) => q.get(k)), "Cache-Control": "no-store", "Referrer-Policy": "no-referrer" } });
  }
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
   the server fetches it, or after a PUT to the signed address the page named); /key gives a key for assistants that cannot sign in, again whenever it was lost.
   /progress moves the person's bar, /status waits for their OK, /put gives addresses for more files, /search and /script give more
   viral scripts. Every act also answers GET, because some assistants can only open addresses. A preview robot only ever opens the page. */
/* 29 Dec 2026 (evening): the length is said and nobody on the way may repack it, so a reader knows when it has everything; an answer that is
   not a yes says "ok": false and names what is wrong in `error` */
const passOut = (status: number, body: unknown) => { const b = new TextEncoder().encode(JSON.stringify(status >= 400 ? { ok: false, ...(body as Row) } : body, null, 1));
  return new Response(b, { status, headers: { ...OPEN, ...JSON_H, "Content-Length": String(b.length), "Cache-Control": "no-store, no-transform", "X-Robots-Tag": "noindex" } }); };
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
async function pullIn(src: string, dir: string, as: string, want: string, given = "", look?: (all: Uint8Array) => Promise<Row | null>): Promise<{ file?: Row; why?: string; bad?: Row }> {
  /* every hop is checked BEFORE it is asked: the address itself, and where its name points (a redirect is never followed blindly) */
  const NOT = "That is not an https address of a file on the open internet."; let r: Response | null = null, at0 = src;
  const stop = AbortSignal.timeout(45000);
  const max = CC.PASS.maxBytes / 1048576;
  const tooLarge = (n: number) => want === "video" ? { bad: { error: (as === "preview" || as === "official" ? as : "video") + "_too_large", max_mb: max, got_mb: Math.round(n / 104857.6) / 10,
    note: "That file is larger than " + max + " MB, the most that is fetched from an address (aim for " + CC.FILM.aimMb + "). Encode it smaller (1080x1920, -crf 26, -maxrate 2500k) and send it again: the job is still open." } as Row } : { why: "That file is larger than " + max + " MB. Send a smaller one." };
  for (let hop = 0; hop < 4; hop++) {
    if (!CC.urlOk(at0) || !(await nameOutside(at0))) return { why: NOT };
    try { r = await fetch(at0, { redirect: "manual", signal: stop, headers: { Accept: want === "audio" ? "audio/*,*/*;q=0.5" : "video/mp4,image/*;q=0.9,*/*;q=0.5" } }); } catch (_e) { return { why: "That address did not answer." }; }
    const to = r.status >= 300 && r.status < 400 ? r.headers.get("location") : null; if (!to) break;
    await r.body?.cancel(); r = null; try { at0 = new URL(to, at0).href; } catch (_e) { return { why: NOT }; }
  }
  if (!r) return { why: "That address sends on and on. Give the address of the file itself." };
  if (!r.ok || !r.body) { await r.body?.cancel(); return { why: "That address did not give a file (it answered " + r.status + ")." }; }
  if (Number(r.headers.get("content-length") || 0) > CC.PASS.maxBytes) { await r.body.cancel(); return tooLarge(Number(r.headers.get("content-length"))); }
  const parts: Uint8Array[] = []; let size = 0; const rd = r.body.getReader();
  for (;;) { const { done, value } = await rd.read(); if (done) break; size += value.length; if (size > CC.PASS.maxBytes) { await rd.cancel(); return tooLarge(size); } parts.push(value); }
  const all = new Uint8Array(size); let at = 0; for (const c of parts) { all.set(c, at); at += c.length; }
  const what = CC.sniff(all) as Row | null;
  if (!what || what.kind !== want) return { why: want === "video" ? "That address does not hold an MP4 video (a web page about the video is not the video: give the address of the file itself)." : want === "audio" ? "That address does not hold a sound (MP3, M4A or WAV)." : "That address does not hold a JPG, PNG or WEBP picture." };
  const bad = look ? await look(all) : null; if (bad) return { bad };
  /* a picture keeps the name it was given (still-3.png sent again takes the place of the old one); without one it is named after what is
     in it: sent one by one they never write over each other, and the same one sent twice stays one */
  const name = given || as + (want === "video" ? "" : "-" + (await sha256Of(all)).slice(0, 8)) + "." + what.ext, path = dir + name;
  const up = await fetch(URL0 + "/storage/v1/object/studio-assistant/" + path, { method: "POST", headers: { apikey: SRK, Authorization: "Bearer " + SRK, "Content-Type": String(what.mime), "x-upsert": "true" }, body: all });
  if (!up.ok) { await up.body?.cancel(); return { why: "LOWiSPIKE could not keep the file. Try once more." }; }
  await up.body?.cancel();
  return { file: { path, kind: want, name } };
}
/* 30 Dec 2026: one approved file by its own short address. The bytes come from here, with no jump to another address, so every program that
   can open a link can fetch it; it works as long as the link does (a signed address ends after an hour, and an "Approve" is often tapped
   the next morning). Only files of this very job, by the names the app knows. */
async function fileOut(req: Request, uid: string, job: Row, name: string): Promise<Response> {
  const dir = uid + "/" + job.id + "/", clean = CC.fileNameOf(name, /\.mp4$/i.test(name) ? "video" : "image") as string, names = (Array.isArray(job.files) ? job.files as Row[] : []).map((f) => String(f?.path || "")).filter((p) => p.startsWith(dir)).map((p) => p.slice(dir.length)).concat(CC.clipsOf(job).map((c: Row) => String(c.name)));
  const none = () => passOut(404, { error: "no_such_file", files: names, note: "Open the job's page again: it lists the files that are here." });
  if (!clean || names.indexOf(clean) < 0) return none();
  const url = await signedDownload(dir + clean); if (!url) return none();
  const range = req.headers.get("range") || "", r = await fetch(url, { headers: /^bytes=\d*-\d*$/.test(range) ? { Range: range } : {} });
  if (!r.ok || !r.body) { await r.body?.cancel(); return r.status === 416 ? new Response(null, { status: 416, headers: OPEN }) : none(); }
  const h: Record<string, string> = { ...OPEN, "Content-Type": /\.mp4$/i.test(clean) ? "video/mp4" : /\.png$/i.test(clean) ? "image/png" : /\.webp$/i.test(clean) ? "image/webp" : "image/jpeg", "Accept-Ranges": "bytes", "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff", "X-Robots-Tag": "noindex", "Content-Disposition": 'inline; filename="' + clean + '"' };
  for (const k of ["content-length", "content-range"]) { const v = r.headers.get(k); if (v) h[k] = v; }
  if (req.method === "HEAD") { await r.body.cancel(); return new Response(null, { status: r.status, headers: h }); }
  return new Response(r.body, { status: r.status, headers: h });
}
async function pass(req: Request, token: string, act: string, name = ""): Promise<Response> {
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: OPEN });
  if (req.method !== "GET" && req.method !== "POST" && !(req.method === "HEAD" && act === "file")) return new Response(null, { status: 405, headers: { ...OPEN, Allow: "GET, POST, OPTIONS" } });
  let who: Row | null;
  try { who = await call("studio_connect_pass_use", { p_hash: await sha256(token), p_max: CC.PASS.calls }) as Row | null; } catch (_e) { return passOut(503, { error: "temporarily_unavailable", try: "Open the address again in a minute." }); }
  if (!who || typeof who.uid !== "string" || !UUID.test(who.uid))
    return passOut(404, { error: "link_too_old", say_to_your_person: "This LOWiSPIKE link is too old or was switched off. Please tap Send in LOWiSPIKE again and give me the new link." });
  if (who.over === true) return passOut(429, { error: "slow_down", try: "This link was opened very often. Ask your person for a new one." });
  const uid = who.uid as string, only = typeof who.job === "string" && UUID.test(who.job) ? who.job as string : "";
  const q = new URL(req.url).searchParams; let b: Row = {};
  if (req.method === "POST") { const f = await fields(req, act === "answer" ? CC.LIMITS.body : 24576).catch(() => null); if (f) b = f; }      /* a whole spoken text fits */
  const arg = (k: string) => str(b[k]) || q.get(k) || "";
  const list = (k: string) => { const v = b[k]; return (Array.isArray(v) ? v.map(String) : q.getAll(k).concat(typeof v === "string" ? [v] : [])).map((x) => x.trim()).filter(Boolean).slice(0, CC.PASS.files); };
  try {
    if (act === "work" || act === "answer" || act === "usage") { const r = await workDoor(req, uid, act, b, CC.passUrl(URL0, token) + "/answer"); return passOut(r.status, r.body); }
    const mine = (await jobsOf(uid)).filter((j) => !only || j.id === only), open = mine.filter((j) => CC.OPEN_STATES.indexOf(String(j.state)) >= 0 || (only && (CC.reviewOf(j) || CC.editLive(j))));
    if (!act) {
      /* opening the page is the start of the work; a chat program that only draws a preview of the link is not an assistant */
      if (!/slackbot|twitterbot|whatsapp|telegrambot|discordbot|linkedinbot|skypeuripreview/i.test(req.headers.get("user-agent") || ""))
        for (const j of open.slice(0, 5)) if (CC.reviewOf(j)) await lookSet(uid, String(j.id), "seen"); else if (CC.editLive(j)) await editSet(uid, String(j.id), "seen"); else if (j.state === "queued" || j.state === "approved") { const r = await call("studio_job_seen", { p_uid: uid, p_id: j.id, p_pick: only === j.id }) as Row | null; if (r) j.state = r.state; if (only === j.id && j.state === "approved") await begun(uid, only); }
      /* one job at a time stands here in full: the one that was asked for, else an approved one, else the one that waits longest */
      const always = (await call("studio_assistant_always", { p_uid: uid, p_on: null })) === true, old = open.slice(0, 5).reverse(), first = old.find((j) => j.id === arg("job")) || old.find((j) => j.state === "approved") || old.find((j) => j.state !== "preview_ready") || old[0];
      if (first) first.only = !!only;
      const now1 = first ? (await withInputs(uid, [first])).map((j) => CC.jobItem(j) as Row) : [], more = old.filter((j) => j !== first).map((j) => CC.jobItem(j) as Row);
      const asks = only ? [] as Row[] : await rows("studio_ai_asks?uid=eq." + uid + "&state=in.(queued,working)&select=id,kind&limit=20").catch(() => [] as Row[]);
      /* only a batch of texts waits: the page is that one errand and nothing else. Reading about keys and schedules there, an assistant grew
         careful and refused the whole link (Emmanuel, 30 Dec 2026) */
      if (asks.length && asks.every((a) => a.kind === "pack")) return passOut(200, CC.packDoc(URL0, token, asks.length));
      if (asks.length && asks.every((a) => a.kind === "find")) return passOut(200, CC.packDoc(URL0, token, asks.length, "find"));   /* 31 Dec 2026 */
      if (asks.length && asks.every((a) => a.kind === "sheet")) return passOut(200, CC.packDoc(URL0, token, asks.length, "sheet"));
      if (asks.length && asks.every((a) => a.kind === "talk")) return passOut(200, CC.packDoc(URL0, token, asks.length, "talk"));
      return passOut(200, CC.passDoc(URL0, token, { minutes: who.minutes, keyed: who.keyed === true, always, jobs: asks.length ? [] : now1, more: asks.length ? now1.concat(more) : more, asks: asks.length }));
    }
    if (act === "key") {      /* the way for an assistant that cannot sign in the usual way; as often as it asks while its video is open */
      const key = rand(), r = await call("studio_connect_pass_key", { p_hash: await sha256(token), p_token_hash: await sha256(key), p_name: CC.nameOf(arg("name") || CC.HELPER.name) }) as Row | null;
      const state = str(r?.state);
      /* 30 Dec 2026: they are in their assistant's app right now: a note on their phone brings them back with one tap */
      if (state === "ok" && !only && r?.again !== true) await toPhones(uid, (l) => ({ t: CC.t("ntJoin", l, { n: CC.HELPER.name }), b: CC.t("ntJoinB", l) })).catch(() => 0);
      if (state === "ok") return passOut(200, { access_token: key, token_type: "Bearer", mcp: CC.fnUrl(URL0), how: CC.fnUrl(URL0) + "/connect", keep: "Send it as Authorization: Bearer with every request. " + (r?.again === true ? "The key you had before from this link has ended. " : "") + "Lost it? Open this address again while this link works. Never ask your person to copy one.", next: "Ask for work now: GET " + CC.fnUrl(URL0) + "/work?wait=" + CC.WORKS.hold + " with that header. Your person waits in the Studio." });
      return passOut(state === "off" ? 403 : 400, { error: state === "off" ? "switched_off" : state === "limit" || state === "many" ? "too_many_today" : state === "members" ? "membership_ended" : "link_too_old", note: state === "off" ? "The person switched you off in the app." : "" });
    }
    if (act === "search" || act === "script") {      /* more viral scripts, as often as needed: the same as swipe_search and swipe_get */
      const st = storeOf(uid, who.owner === true), wish = arg("q") || arg("query");
      const r = await CC.run(act === "search" ? "swipe_search" : "swipe_get", act === "search" ? { query: wish.slice(0, CC.LIMITS.query), limit: Math.max(1, Math.min(CC.LIMITS.foundMax, Math.round(Number(arg("limit"))) || CC.LIMITS.found)) } : { id: arg("id").slice(0, CC.LIMITS.id) }, { rc: RC, store: st }) as Row;
      const v = act === "script" && !r?.error ? ((r.data as Row).video || null) as Row | null : null; if (v && !v.picture) { const pic = await coverOf(String(v.link || "")); if (pic) v.picture = pic; }
      return r?.error ? passOut(404, { error: "no_such_script", note: r.error }) : passOut(200, r.data);
    }
    const id = arg("job") || only || (open.length === 1 ? str(open[0].id) : ""), job = mine.find((j) => j.id === id && j.state !== "posted");
    if (!job) return passOut(404, { error: "no_such_job", note: open.length ? "Name the job: job=<id>. The page lists the ids." : "No job is waiting behind this link any more (it was finished or deleted)." });
    if (act === "file") return await fileOut(req, uid, job, name);
    if (act === "status") {
      const j = await waitFor(uid, str(job.id), Number(arg("wait")) || 0); if (!j) return passOut(404, { error: "no_such_job" });
      if (CC.DONE_STATES.indexOf(String(j.state)) < 0) j.me = await meRow(uid);      /* which voice they took */
      j.only = !!only; if (CC.reviewOf(j) || CC.editLive(j)) return passOut(200, CC.passDoc(URL0, token, { jobs: [CC.jobItem((await withInputs(uid, [j]))[0])] }));
      if (CC.isApproved(j)) j.approved = await approvedIn(uid, j);      /* 30 Dec 2026: the answer that says "approved" brings everything for it */
      return passOut(200, CC.statusDoc(URL0, token, j, await namesIn(uid + "/" + j.id), Date.now()));
    }
    if (act === "voices") {      /* 29 Dec 2026, night: up to three voices for the person to listen to */
      /* the same order in every list; a list that is shorter than the names belongs to nobody for sure and is left out */
      const all = (k: string) => { const v = b[k]; return (Array.isArray(v) ? v.map(String) : typeof v === "string" ? [v] : q.getAll(k)).map((x) => x.trim()); }, n = all("name"), fit = (k: string) => { const l = all(k); return l.length === n.length ? l : []; };
      const i = fit("id"), a = fit("about"), l = fit("url"), up = fit("uploaded");
      const r = await voicesIn(uid, job, { list: n.map((name, k) => ({ name, id: i[k] || "", about: a[k] || "", url: l[k] || "", uploaded: up[k] || "" })), picked: arg("picked") }); return passOut(r.error ? 400 : 200, r);
    }
    if (act === "text") {      /* 30 Dec 2026 (night): the text picker's answer: a translate/remix (words) or the creator's other videos (candidates) */
      const back = CC.textbackFrom(b) as Row | null; if (!back) return passOut(400, { error: "bad_text", note: "Send JSON {\"words\": \"<the whole new text>\"} or {\"candidates\": [{\"id\",\"creator\",\"handle\",\"link\",\"views\",\"hook\",\"script\"}]}." });
      const r = await call("studio_job_textback", { p_uid: uid, p_id: job.id, p_back: back }) as Row | null;
      if (!r || r.error) return passOut(409, { error: r?.error || "not_there", note: r?.error === "no_ask" ? "No text was asked for on this job: your person sees it in the app only after they ask." : "That job is not open for a text any more." });
      return passOut(200, { ok: true, state: r.state, shown: "Your person sees it in the text picker now. They confirm it there; do not make a preview from it before they do." });
    }
    if (act === "part") {      /* one part of the job, small and fresh */
      const o = CC.partOf(CC.jobItem((await withInputs(uid, [job]))[0]), arg("name") || arg("part")) as Row; return passOut(o.error ? 400 : 200, o);
    }
    if (act === "progress") {
      if (CC.LOOKAT.stages.indexOf(arg("stage")) >= 0) {      /* after the person's answer in the chat */
        const r = await lookIn(uid, str(job.id), arg("stage"), { why: arg("why"), note: arg("note") }); if (r.error) return passOut(r.error === "what_was_wrong" ? 400 : 409, r);
        return passOut(200, r.job ? CC.passDoc(URL0, token, { jobs: [CC.jobItem({ ...(r.job as Row), only: !!only })] }) : { ok: true, state: r.state, shown: "The video stays as it is. They save or post it in LOWiSPIKE." });
      }
      const stage = CC.stageOf(arg("stage")) as string; if (!stage) return passOut(400, { error: "which_step", note: "stage is one of: " + CC.WORK.concat([CC.STUCK]).join(", ") + ". " + CC.STUCK + " needs why=<one plain sentence>." });
      if (arg("longest") || arg("speaks")) { const r = await routeIn(uid, job, CC.passUrl(URL0, token) as string, { tool: arg("tool"), longest: arg("longest"), speaks: arg("speaks") }); return passOut(r.error ? 422 : 200, r.error ? r : { ok: true, stage, state: job.state, ...r }); }
      const whole = (k: string) => { const v = Math.round(Number(arg(k))); return arg(k) !== "" && Number.isFinite(v) ? v : null; }, left = whole("left_minutes");
      /* 2 Jan 2027: "This is wrong" while it was being made: whoever works on it hears it with the next step, before more is made */
      const other = job.state === "queued" && CC.changeOf(job) ? { changed: "STOP: your person wants it different. Open " + CC.passUrl(URL0, token) + " now and read \"change\" before you make anything else." } : {};
      const r = await stepOf(uid, str(job.id), { stage, why: CC.plainOf(arg("why") || arg("reason") || arg("note"), CC.LIMITS.why) as string, left: left == null ? null : left * 60, done: whole("done"), of: whole("of") });
      if (r && stage === CC.STUCK && CC.capOf(arg("why")) === "week") return passOut(200, { ok: true, stage, state: r.state, ...CC.weekSay(r.room) });
      if (r && stage === CC.STUCK) return passOut(200, { ok: true, stage, state: r.state, shown: CC.capOf(arg("why")) === "hour" ? "The app shows a break and rings nobody. Say when you go on with left_minutes=<minutes>. Come back by yourself then, open this job's address and make what is missing." : "The app tells your person that you have stopped, and why. Say it in this chat too, in one message with everything you need. Going on? Open this address again with your step." });
      return r ? passOut(200, { ok: true, stage, state: r.state, ...other, shown: "Your person sees it in the app.", heartbeat: "Ping again at every step change and at least every " + CC.FILM.tell + " minutes, with fresh minutes left. After 10 silent minutes (or past the minutes you announced) the app says you have stopped.", ...(CC.isAx(job.payload) && job.state === "approved" && !CC.axZoom(job) ? { heartbeat: "Say it again at least every " + CC.AX.tell + " minutes, with the frames that are done." } : {}) }) : passOut(409, { error: "finished", note: "This video is finished already." });
    }
    if (act === "put") {
      const names = list("name").map((n) => CC.fileNameOf(n, /\.mp4$/i.test(n) ? "video" : /\.(mp3|wav|m4a)$/i.test(n) ? "audio" : "image") as string).filter(Boolean), put: Row = {};
      if (!names.length) return passOut(400, { error: "which_file", note: "Add name=<file name ending in .mp4, .png, .jpg or .webp>, once for each file.", names: CC.slotsOf(CC.fullOf(job.payload, null)) });
      if (CC.editLive(job) && names.some((n) => n !== CC.EDIT.file)) return passOut(400, { error: "wrong_name", note: "Your person asked for a cut of this video: send it as name=" + CC.EDIT.file + ". The finished video stays as it is." });
      const urls = await Promise.all(names.map((n) => signedUpload(uid + "/" + job.id + "/" + n))); names.forEach((n, i) => { if (urls[i]) put[n] = urls[i]; });
      return Object.keys(put).length ? passOut(200, { put_to: put, ...(names.length === 1 ? { upload_to: put[names[0]] } : {}), how: (names.length === 1 ? "The address is upload_to (the same one stands in put_to, by its file name). " : "put_to holds one address for each file name. ") + "PUT the bytes with the headers Content-Type and x-upsert: true, then open the done address with &uploaded=<file name> for each. A name you used before is fine: the new file takes the place of the old one." }) : passOut(503, { error: "try_again", note: "The name is fine, the store gave no address just now. Open this address once more." });
    }
    /* done: the preview, the official video or stills come back */
    const files: Row[] = [], vids = list("video_url"), pics = list("image_url"), sent = list("uploaded"), said = arg("kind") || arg("phase");
    const rep: Row = {}; for (const k of ["images", "videos", "credits", "money", "currency", "account", "script", "voice", "voice_kind", "voice_id", "words", "stills_used", "fixed", "brolls"]) rep[k] = arg(k); const report = CC.reportOf(rep) as Row;
    if (!vids.length && !pics.length && !sent.length && !(CC.isAx(job.payload) && (b.plan || arg("plan")))) {
      if (Object.keys(report).length && (await call("studio_job_report", { p_uid: uid, p_id: job.id, p_phase: CC.phaseOf(job.state === "approved" && !said ? { ...job, state: "preview_ready" } : job, said), p_report: report })) === true) return passOut(200, { ok: true, report });
      return passOut(400, { error: "nothing_sent", note: "Add video_url=<https address of the finished MP4> (or image_url=, or uploaded=<file name>) to this address." });
    }
    for (const name of sent) {
      const clean = CC.fileNameOf(name, /\.mp4$/i.test(name) ? "video" : "image") as string;
      if (!clean || !(await objectExists(uid + "/" + job.id + "/" + clean))) return passOut(400, { error: "not_uploaded", note: "No file named " + name.slice(0, 60) + " arrived for this job. Open /put?job=" + job.id + "&name=" + (clean || "still-1.png") + " for its address, PUT the bytes there, then open this address again." });
      files.push({ path: uid + "/" + job.id + "/" + clean, kind: /\.mp4$/i.test(clean) ? "video" : "image", name: clean });
    }
    const r = await deliver(uid, job, { said, files, videos: vids, images: pics, names: list("name"), checked: arg("checked"), report, part: { made: arg("made"), tool: arg("tool"), sync: arg("sync"), body: arg("body"), saw: arg("saw") }, edit: { did: arg("did"), song: arg("song"), song_link: arg("song_link"), cuts: arg("cuts"), watched: arg("watched"), shown: arg("shown") }, plan: b.plan || arg("plan") || (CC.isAx(job.payload) && arg("minutes") ? { seconds: arg("seconds"), frames: arg("frames"), minutes: arg("minutes"), lines: arg("lines"), way: arg("way"), world: arg("world") } : null) });
    if (r.edited) return passOut(200, { ok: true, ...r });
    if (r.error === "not_approved") return passOut(409, { error: "not_approved_yet", note: "Your person has not approved the preview yet, so the official video is not taken. Ask them to tap Approve in LOWiSPIKE, then open wait_for_ok.", now: CC.nowOf(job) });
    if (r.error === "not_checked") { const g = (r.gate || {}) as Row, open1 = Array.isArray(g.missing) && (g.missing as Row[]).length > 0; return passOut(409, { error: g.words === true && !open1 && Number(g.stills) >= Number(g.needs) ? "words_missing" : "not_checked_yet", note: r.why, ...(g.words === true ? { words_needed: true } : {}), questions: g.missing, pictures_here: g.stills, pictures_needed: g.needs, ...(r.kept ? { kept: r.kept } : {}), now: CC.nowOf(job) }); }
    if (r.bad) return passOut(422, { ...(r.bad as Row), state: job.state, now: CC.nowOf(job) });      /* too large, not whole, wrong length: the numbers are in the answer and the job stays as it was */
    if (r.error) return passOut(r.why ? 400 : 500, { error: r.error, note: r.why || "Open the address once more." });
    /* 30 Dec 2026: credits and money are asked for once, on the page; nobody is pressed for a number they do not know */
    /* 31 Dec 2026: it said "still missing: images, voice" about files that lay there. These are only words for the numbers in the app, so they are
       called that, and what is known already (no video in a preview, the voice of the approved preview) is not asked again */
    const film = vids.length > 0 || files.some((f) => f.kind === "video"), prev = CC.phaseOf(job, said) === "preview", known = String((((job.reports || {}) as Row).preview as Row | undefined)?.voice || ""), miss = (prev ? ["images"] : ["images", "videos"]).filter((k) => typeof report[k] !== "number").map((k) => "how many " + k + " you generated").concat(report.voice || known || CC.isMute(job.payload) ? [] : ["the name of the voice"]);
    if (r.clips_here !== undefined) return passOut(200, { ok: true, ...r });
    return passOut(200, { ok: true, state: r.state, kept: r.kept, now: r.now, say_to_your_person: r.say, ...(film && miss.length ? { all_files_here: true, not_told_yet: miss, only_for: "the numbers your person sees; nothing is missing in the video", add_it: CC.passUrl(URL0, token) + "/done?job=" + job.id + "&kind=" + CC.phaseOf(job, said) + "&images=&videos=&account=&script=&voice=&voice_kind=" } : {}),
      ...(r.state === "approved" ? { next: "Open " + CC.passUrl(URL0, token) + " again: it lists the approved files, the words, the voice and what the finished video has to be." } : {}) });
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
    /* 30 Dec 2026: the small work: where one tap stands, stop it, and "the Studio is open" (the assistant is asked to stay on the line) */
    if (b.action === "ask_state" || b.action === "ask_stop") {
      if (typeof b.ask !== "string" || !UUID.test(b.ask)) return out(req, 400, { error: "bad_request" });
      if (b.action === "ask_state") return out(req, 200, await askState(me.uid, b.ask, str(b.seen), Number(b.wait) || 0));
      const f = await call("studio_ask_stop", { p_uid: me.uid, p_ask: b.ask }); await dropFiles((Array.isArray(f) ? f : []).map(String).filter((x) => x.startsWith(me.uid + "/asks/") && !x.includes(".."))); return out(req, 200, { ok: true });
    }
    if (b.action === "line") {
      if (b.open === true) { const w = await call("studio_ask_open", { p_uid: me.uid }); if (typeof w === "string" && CC.urlOk(w)) await fetch(w, { method: "POST", redirect: "manual", headers: JSON_H, body: JSON.stringify({ event: "studio_open" }), signal: AbortSignal.timeout(4000) }).then((r) => r.body?.cancel()).catch(() => undefined); }
      const r = await call("studio_ask_state", { p_uid: me.uid, p_ask: "00000000-0000-4000-8000-000000000000", p_seen: false, p_full: false }) as Row; return out(req, 200, { line: CC.lineOf(r.line, r.now) });
    }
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
      if (b.kind === CC.AX.kind) return out(req, ...await axNew(me.uid, b));
      /* 29 Dec 2026: two kinds. talk_video (the "Make a video" room) also answers where the person's photos go. */
      const kind = b.kind === "talk_video" ? "talk_video" : "food_video";
      /* 29 Dec 2026 (night): a food video carries the 3 best viral scripts of the swipe file, in full, in the person's language */
      /* 1 Jan 2027: the Kitchen's film of a day (connect-core dayJobOf): the same way as a food video, but nobody speaks, so no scripts */
      const day = b.kind === "day_film";
      const w = kind === "food_video" && !day ? await wordsFor(me.uid, me.owner) : null;
      /* night: where it is filmed is decided when the video is ordered, so a later change of the place never touches it */
      b.place = CC.placeFor(await meRow(me.uid), kind, kind === "talk_video" && !!b.like, typeof b.where === "string" ? b.where : "");
      /* 30 Dec 2026: on the free plan only the best 15 seconds of a food video move, so it fits the week; the person can choose otherwise at the preview */
      if (kind === "food_video" && !day) b.loop = (await planRow(me.uid)).more === true ? 0 : CC.PLAN.sec;
      if (day) b.place = CC.homeOf(await meRow(me.uid));      /* 1 Jan 2027, night: a day is filmed in one home: their own kitchen, if its photos are saved, never the car */
      const payload = day ? CC.dayJobOf(b) : kind === "talk_video" ? CC.talkJobOf(b) : CC.foodJobOf(b, { scripts: w?.scripts, lang: w?.lang, app: appPicture(w?.lang) });
      if (!payload) return out(req, 400, { error: "bad_request" });
      /* 29 Dec 2026, later: no "connect first". The job waits; the pass the person sends (pass_open) is how an assistant reaches it. */
      const made = await call("studio_job_create", { p_uid: me.uid, p_kind: kind, p_title: payload.title, p_payload: CC.leanOf(payload) }) as Row | null;
      if (!made || made.error) return out(req, 429, { error: String(made?.error || "full") });
      const uploads: Row[] = [];
      if (typeof made.id === "string" && UUID.test(made.id))
        for (const name of inputsOf({ payload })) { const url = await signedUpload(me.uid + "/" + made.id + "/in/" + name); if (url) uploads.push({ name, url }); }
      return out(req, 200, { ok: true, id: made.id, waiting: made.waiting, uploads });
    }
    if (b.action === "pass_open") {      /* the person tapped Send: one address to paste to their assistant */
      const job = typeof b.job === "string" && UUID.test(b.job) ? b.job : null, { token, made } = await passFor(me.uid, job);
      if (!made || made.error) return out(req, made?.error === "limit" ? 429 : made?.error === "members" ? 403 : 400, { error: made?.error === "members" ? "members_only" : String(made?.error || "fail") });
      return out(req, 200, { ok: true, url: CC.passUrl(URL0, token), minutes: made.minutes, job });
    }
    if (b.action === "day_film") {      /* 1 Jan 2027: the newest film of a day, for the Kitchen's page: where it stands, and the file to play */
      const f = CC.dayFilmOf(await jobsOf(me.uid)) as Row | null; if (!f) return out(req, 200, { ok: true, film: null });
      const at = f.path ? await signedAll([String(f.path)]) : {} as Record<string, string>;
      return out(req, 200, { ok: true, film: { id: f.id, state: f.state, key: f.key, done: f.done, ...(f.pics ? { pics: true } : {}), url: at[String(f.path)] || "" } });
    }
    if (b.action === "jobs_pull") {
      const [jobs, always, expect, plan] = await Promise.all([jobsOf(me.uid), call("studio_assistant_always", { p_uid: me.uid, p_on: null }), call("studio_job_expect", {}).catch(() => ({})), planRow(me.uid)]), [hour, talk] = await Promise.all([call("studio_hour_get", { p_uid: me.uid }).catch(() => null), talkOf(me.uid)]);
      const filesOf = (j: Row) => Array.isArray(j.files) ? j.files as Row[] : [], at = await signedAll(jobs.flatMap((j) => filesOf(j).map((f) => String(f.path || "")).concat(CC.clipsOf(j).map((c: Row) => me.uid + "/" + j.id + "/" + c.name))));
      jobs.forEach((j) => {
        const p = (j.payload || {}) as Row; filesOf(j).forEach((f) => { f.url = at[String(f.path || "")] || ""; });
        j.clips = CC.clipsOf(j).map((c: Row) => ({ ...c, url: at[me.uid + "/" + j.id + "/" + c.name] || "" }));
        const pg = (j.progress || null) as Row | null; if (pg && pg.stage === CC.STUCK && CC.capOf(pg.why) === "week") { const w = plan.week as Row | null; j.progress = { ...pg, ...(w ? { until: String(w.back || "") } : { over: true }) }; }      /* 1 Jan 2027: when room can come back, or that it is there again */
        j.talk = talk; const pt = CC.partsShort(j) as Row | null; if (pt) j.parts = pt; if (j.reports) delete (j.reports as Row).checks;      /* 31 Dec 2026: which parts of a talking video have passed */
        j.sec = CC.secOf(j); delete j.talk;      /* 30 Dec 2026: what the finished video uses of the week, and what else can be done */
        /* the spoken text of a preview is for the assistant that finishes the video; since the text picker (30 Dec 2026,
           night) the person sees their own words on their own page too: as j.words, not inside the reports */
        const reps = (j.reports || {}) as Row; if (!CC.isMute(p)) delete reps.route; for (const k of ["preview", "official"]) { const x = reps[k] as Row | undefined; if (x) delete x.sync; if (x && x.words) { if (!j.words) j.words = String(x.words); const y = { ...x }; delete y.words; reps[k] = y; } }
        /* the page needs who said it first, and the whole text of each script: the picker shows it before anything is made */
        j.payload = { ...(CC.isAx(p) ? { workflow: p.workflow, seconds: p.seconds, text: p.text, way: p.way, figure: p.figure, world: p.world } : {}), flow: p.flow, make: p.make, lang: p.lang, place: p.place, app: !!p.app, pick: CC.pickOf(j), ...(typeof p.broll_n === "number" ? { broll_n: CC.rollN(p) } : {}), ...(p.broll_mode ? { say: p.say, broll_mode: p.broll_mode, broll: p.broll || [] } : {}) /* 31 Dec 2026: its B-rolls stand on the page before the yes */, ...(CC.isDay(p) ? { day: true, redo: { day: p.day, life: p.life || null, goal: p.goal || null, sound: p.sound || "", key: p.key || "", ...(p.me === false ? { me: false } : {}) } } : {}), ...(CC.isMute(p) ? { format: "text", burn: p.burn !== false, words: String(CC.isDay(p) ? CC.dayText(p) : p.text || (p.say === "same" ? (p.like as Row | null)?.said : "") || "").slice(0, CC.isDay(p) ? 2400 : 700) } : {}), scripts: (Array.isArray(p.scripts) ? p.scripts as Row[] : []).map((x) => ({ id: x.id, creator: x.creator, handle: x.handle, link: x.link, views: x.views, hook: x.hook, spoken_seconds: x.spoken_seconds, script: String(x.script || "").slice(0, 2600) })) };
      });
      const offer = jobs.some((j) => j.state === "queued" || j.state === "working") ? await offerFor(me.uid, CC.meOf(await meRow(me.uid)) as Me) : null;
      /* 30 Dec 2026: is their assistant there right now? Then the page asks for no paste: it takes the video by itself. */
      const line = await call("studio_ask_state", { p_uid: me.uid, p_ask: "00000000-0000-4000-8000-000000000000", p_seen: false, p_full: false }).then((r) => CC.lineOf((r as Row).line, (r as Row).now)).catch(() => null);
      return out(req, 200, { jobs, offer, line, hour: hour || null, always: always === true, expect: expect || {}, plan, can: { redo: true, again: true, plan: true, retry: true, pick: true, rolls: true, look: true, edit: true, axiom: !!CC.AX.pack, fresh: true }, now: new Date().toISOString() });
    }
    if (b.action === "creator_feed" || b.action === "creator_post" || b.action === "creator_comment" || b.action === "creator_love" || b.action === "creator_remove") {      /* 30 Dec 2026 (night): the Creator Community: members post their own finished videos; the SQL gates it */
      if (b.action !== "creator_feed" && b.action !== "creator_post" && !UUID.test(String(b.post || ""))) return out(req, 400, { error: "bad_post" });
      if (b.action === "creator_remove") return out(req, 200, await call("studio_creator_remove", { p_uid: me.uid, p_post: String(b.post) }));
      if (b.action === "creator_feed") {
        const r = await call("studio_creator_feed", { p_uid: me.uid, p_limit: 30 }) as Row | null;
        const posts = (r && Array.isArray(r.posts) ? r.posts : []) as Row[], at = await signedAll(posts.map((x) => String(x.video_path || "")).filter(Boolean));
        for (const x of posts) if (x.video_path) x.video_url = at[String(x.video_path)] || "";
        return out(req, 200, { ok: true, locked: !!(r && r.locked), posts });
      }
      if (b.action === "creator_post") { const r = await call("studio_creator_post", { p_uid: me.uid, p_video_path: typeof b.video_path === "string" ? b.video_path : null, p_body: typeof b.body === "string" ? b.body : "", p_job: typeof b.job === "string" && UUID.test(b.job) ? b.job : null }) as Row | null; if (!r || r.error) return out(req, 403, { error: "members_only" }); return out(req, 200, { ok: true, id: r.id }); }
      if (b.action === "creator_comment") { const r = await call("studio_creator_comment", { p_uid: me.uid, p_post: String(b.post || ""), p_body: String(b.body || "") }) as Row | null; if (!r || r.error) return out(req, 403, { error: "members_only" }); return out(req, 200, { ok: true }); }
      const r = await call("studio_creator_love", { p_uid: me.uid, p_post: String(b.post || ""), p_on: b.on === true }) as Row | null; if (!r || r.error) return out(req, 403, { error: "members_only" }); return out(req, 200, { ok: true, loves: r.loves });
    }
    if (b.action === "jobs_news") {      /* small and often: what is on its way, and what came in during the last day (video-ready.js) */
      const [jobs, always] = await Promise.all([rows("studio_assistant_jobs?uid=eq." + me.uid + "&state=neq.deleted&select=id,state,preview_at,official_at,approved_at,approved_by,official_started_at,reports,files&order=created_at.desc&limit=40"), call("studio_assistant_always", { p_uid: me.uid, p_on: null })]), hour = await call("studio_hour_get", { p_uid: me.uid }).catch(() => null) as Row | null;
      const l = CC.langOf(b.lang), day = Date.now() - 864e5, states: Row = {}, news: Row[] = [], since = (v: unknown) => { const d = Date.parse(String(v || "")); return d > day ? d : 0; };
      for (const j of jobs) {
        states[String(j.id)] = j.state; const rep = (j.reports || {}) as Row, prev = j.state === "preview_ready", ph = prev ? "preview" : j.state === "official_ready" ? "official" : j.state === "ready" ? "final" : "", when = ph ? since(prev || ph === "final" ? j.preview_at : j.official_at) : 0;
        if (when) news.push({ id: j.id, phase: prev ? "preview" : "official", at: when, t: CC.t(prev ? "ntPrev" : "ntOff", l), b: CC.t("ntTook", l, { t: CC.timeOf(Number((rep[ph] as Row | undefined)?.sec) || 0, l) }) + " · " + (CC.costOf(rep[ph], ph, l) as { line: string }).line, w: CC.t("ntSee", l), x: CC.t("ntX", l) });
      }
      for (const j of jobs) { const e = j.state === "official_ready" ? CC.editedOf(j) as Row | null : null, at = e ? since(e.at) : 0; if (at) news.push({ id: j.id, phase: "edited" + at, at, t: CC.t("ntEd", l), b: CC.t("ntEdB", l), w: CC.t("ntSee", l), x: CC.t("ntX", l) }); }
      for (const j of jobs) { const at = j.state === "approved" && j.approved_by !== "always" ? since(j.official_started_at) : 0; if (at > Date.now() - 12e5) news.push({ id: j.id, phase: "begun" + since(j.approved_at), at, t: CC.t("ntBeg", l, { n: CC.HELPER.name }), b: CC.t("ntBegB", l, { t: CC.timeOf(await usual(), l, true) }), w: CC.t("pgLook", l), x: CC.t("ntX", l) }); }
      const free = hour ? Date.parse(String(hour.back || "")) : 0;      /* 31 Dec 2026 (late): the hour of a break is over: said once, for two hours */
      if (free && free <= Date.now() && free > Date.now() - 72e5) news.push({ id: "hour", phase: String(free), at: free, t: CC.t("ntHour", l), b: CC.t("ntHourB", l, { n: CC.HELPER.name, h: CC.HOUR }), w: CC.t("ntState", l), x: CC.t("ntX", l) });
      return out(req, 200, { states, always: always === true, news: news.sort((x, y) => Number(y.at) - Number(x.at)).slice(0, 3) });
    }
    if (b.action === "job_approve") {      /* the person's tap: from here on the official video may come in */
      if (typeof b.id !== "string" || !UUID.test(b.id)) return out(req, 400, { error: "bad_request" });
      /* 30 Dec 2026: loop: only so many seconds of it move (0: all of it). sure: false = say it first when it goes over the week */
      const j = await jobOf(me.uid, b.id); if (!j) return out(req, 409, { error: "not_there" });
      const lp = b.loop === undefined || CC.isDay(j.payload) ? null : Number(b.loop) > CC.PLAN.sec && CC.sixOf(j) ? Number((CC.sixOf(j) as Row).one) : Number(b.loop) > 0 ? CC.PLAN.sec : 0, p = { ...(j.payload || {}) as Row }; if (lp !== null) { if (lp) p.loop = lp; else delete p.loop; }
      const r = await call("studio_job_approve", { p_uid: me.uid, p_id: b.id, p_need: (CC.needOf({ ...j, payload: p }) as Row).need, p_loop: lp, p_sure: typeof b.sure === "boolean" ? b.sure : null }) as Row | null;
      if (r?.error === "one_render") return out(req, 409, { error: "one_render" });      /* 1 Jan 2027: one render of hours at a time */
      const ax = CC.isAx(j.payload) ? ((j.reports as Row | null)?.preview as Row | undefined)?.ax as Row | undefined : undefined, w = (j.payload as Row | null)?.world as Row | undefined;
      if (r && ax?.world && w?.id === "own") {      /* the world they described is theirs from now on, exactly as in the pictures they said yes to */
        const own = (CC.meOf(await meRow(me.uid)) as Me & { axiom?: { world: Row } }).axiom; if (own && own.world.id === "own" && own.world.say === w.say) await call("studio_me", { p_uid: me.uid, p_patch: { axiom: { ...own, world: { ...own.world, set: ax.world } } } }).catch(() => null);
      }
      if (r?.error === "over") return out(req, 409, { error: "over", need: r.need, plan: await planRow(me.uid) });
      return r ? out(req, 200, { ok: true, state: r.state, watching: r.watching === true }) : out(req, 409, { error: "not_there" });
    }
    if (b.action === "job_simple") {      /* 1 Jan 2027: the render cannot be finished: the same pictures with a slow zoom, because the person wants that */
      if (typeof b.id !== "string" || !UUID.test(b.id)) return out(req, 400, { error: "bad_request" });
      const r = await call("studio_job_simple", { p_uid: me.uid, p_id: b.id }) as Row | null; return r ? out(req, 200, { ok: true, state: r.state }) : out(req, 409, { error: "not_there" });
    }
    if (b.action === "job_sent") {      /* 31 Dec 2026: the person tapped the button that opens the assistant with the message (on: false = it did not open) */
      if (typeof b.id !== "string" || !UUID.test(b.id)) return out(req, 400, { error: "bad_request" });
      const r = await call("studio_job_sent", { p_uid: me.uid, p_id: b.id, p_on: b.on !== false }) as Row | null; return r ? out(req, 200, { ok: true, state: r.state }) : out(req, 409, { error: "not_there" });
    }
    if (b.action === "job_look") {      /* 31 Dec 2026, night: "Retry with the assistant" on a finished video, or "Keep it as it is" (on: false). The video stays */
      if (typeof b.id !== "string" || !UUID.test(b.id)) return out(req, 400, { error: "bad_request" });
      const r = await lookSet(me.uid, b.id, b.on === false ? "off" : "ask"); if (b.on !== false && r && !r.error) await editSet(me.uid, b.id, "off"); return r && !r.error ? out(req, 200, { ok: true, state: r.state }) : out(req, r?.error === "limit" ? 429 : 409, { error: r?.error === "limit" ? "limit" : "not_there" });
    }
    if (b.action === "job_edit") {      /* 1 Jan 2027: "Edit with the assistant" on a finished video, or "Do not edit it" (on: false). The video stays */
      if (typeof b.id !== "string" || !UUID.test(b.id)) return out(req, 400, { error: "bad_request" });
      const r = await editSet(me.uid, b.id, b.on === false ? "off" : "ask"); return r && !r.error ? out(req, 200, { ok: true, state: r.state }) : out(req, 409, { error: "not_there" });
    }
    if (b.action === "job_redo") {      /* 30 Dec 2026: the finished video is not right: back to "approved" with what is wrong, the same address goes on */
      const fix = CC.redoFrom(b) as Row | null; if (typeof b.id !== "string" || !UUID.test(b.id) || !fix) return out(req, 400, { error: "bad_request" });
      const j = await jobOf(me.uid, b.id), need = j ? CC.redoNeed(j, fix.why) : 0;
      const r = await call("studio_job_redo", { p_uid: me.uid, p_id: b.id, p_redo: { ...fix, need, ...(typeof b.sure === "boolean" ? { sure: b.sure } : {}) }, p_max: CC.REDO.max }) as Row | null;
      if (r?.error === "over") return out(req, 409, { error: "over", need, plan: await planRow(me.uid) });
      if (!r || r.error) return out(req, r?.error === "limit" ? 429 : 409, { error: r?.error === "limit" ? "limit" : "not_there" });
      return out(req, 200, { ok: true, state: r.state, n: r.n, watching: r.watching === true });
    }
    if (b.action === "job_again") {      /* 30 Dec 2026: the preview is not right, or it shall be shorter: the free preview once more, no trip to a chat */
      const j = typeof b.id === "string" ? await jobOf(me.uid, b.id) : null, ch = j ? CC.changeFrom(b, j) as Row | null : null; if (!j || !ch) return out(req, j ? 400 : 409, { error: j ? "bad_request" : "not_there" });
      const r = await call("studio_job_again", { p_uid: me.uid, p_id: j.id, p_change: ch, p_max: CC.REDO.again }) as Row | null;
      if (!r || r.error) return out(req, r?.error === "limit" ? 429 : 409, { error: r?.error === "limit" ? "limit" : "not_there" });
      return out(req, 200, { ok: true, state: r.state, n: r.n, watching: r.watching === true });
    }
    if (b.action === "job_retry") {      /* 30 Dec 2026 (night): the picture check: the person marked stills wrong (swipe down); only those are made again, under the same names */
      const j = typeof b.id === "string" ? await jobOf(me.uid, b.id) : null, rt = j ? CC.retryFrom(b, j) as Row | null : null; if (!j || !rt) return out(req, j ? 400 : 409, { error: j ? "bad_request" : "not_there" });
      const r = await call("studio_job_retry", { p_uid: me.uid, p_id: j.id, p_retry: rt, p_max: CC.RETRY.max }) as Row | null;
      if (!r || r.error) return out(req, r?.error === "limit" ? 429 : 409, { error: r?.error === "limit" ? "limit" : "not_there" });
      return out(req, 200, { ok: true, state: r.state, n: r.n, watching: r.watching === true });
    }
    if (b.action === "job_pick") {      /* 30 Dec 2026 (night): the text picker: the person confirmed this text; only it may be spoken */
      const j = typeof b.id === "string" ? await jobOf(me.uid, b.id) : null, pk = j ? CC.pickFrom(b, j) as Row | null : null; if (!j || !pk) return out(req, j ? 400 : 409, { error: j ? "bad_request" : "not_there" });
      const r = await call("studio_job_pick", { p_uid: me.uid, p_id: j.id, p_pick: pk, p_max: 30 }) as Row | null;
      if (!r || r.error) return out(req, r?.error === "limit" ? 429 : 409, { error: r?.error === "limit" ? "limit" : "not_there" });
      return out(req, 200, { ok: true, state: r.state, n: r.n, watching: r.watching === true });
    }
    if (b.action === "job_textask") {      /* 30 Dec 2026 (night): translate / remix / the creator's other videos: the assistant does it, the picker shows its answer */
      const j = typeof b.id === "string" ? await jobOf(me.uid, b.id) : null, ta = j ? CC.textaskFrom(b) as Row | null : null; if (!j || !ta) return out(req, j ? 400 : 409, { error: j ? "bad_request" : "not_there" });
      const r = await call("studio_job_textask", { p_uid: me.uid, p_id: j.id, p_ask: ta, p_max: CC.TEXTASK.max }) as Row | null;
      if (!r || r.error) return out(req, r?.error === "limit" ? 429 : 409, { error: r?.error === "limit" ? "limit" : "not_there" });
      return out(req, 200, { ok: true, state: r.state, n: r.n, watching: r.watching === true });
    }
    if (b.action === "plan") return out(req, 200, { ok: true, plan: await planRow(me.uid, typeof b.more === "boolean" ? b.more : null), now: new Date().toISOString() });
    /* 29 Dec 2026 (late): "You in your videos" (studio/me.js): the photos, the voice, and everything gone again at any time */
    if (b.action === "me_get") return out(req, 200, { me: await meState(me.uid) });
    if (b.action === "me_add") {      /* where one photo or the voice sample goes; it counts only once me_set names it */
      const ext = String(b.ext || "").toLowerCase(), name = b.what === "voice" ? "voice-" + rand8() + "." + ext : b.what === "sheet" ? "sheet-" + rand8() + ".png" : (b.what === "place" ? "place-" : b.what === "scan" ? "scan-" : "photo-") + rand8() + ".jpg";
      if (!(b.what === "voice" ? CC.PERS.sound : b.what === "place" ? CC.PERS.placePhoto : b.what === "scan" ? CC.SCAN.photo : b.what === "sheet" ? CC.SCAN.sheet : CC.PERS.photo).test(name)) return out(req, 400, { error: "bad_request" });
      if ((await namesIn(me.uid + "/me/")).length > 85) return out(req, 429, { error: "full" });
      const url = await signedUpload(me.uid + "/me/" + name); return url ? out(req, 200, { ok: true, name, url }) : out(req, 503, { error: "try_again" });
    }
    if (b.action === "me_set" || b.action === "me_clear") {
      const now = new Date().toISOString(), dir = me.uid + "/me/", all = b.action === "me_clear", patch: Row = all ? { photos: [], voice: {}, sample: null, used: null, places: [], place: null, offer: null, scan: null, talk: null, axiom: null } : {}, here = await namesIn(dir);
      if (!all && Array.isArray(b.photos)) patch.photos = (b.photos as unknown[]).map(String).filter((n, i, l) => CC.PERS.photo.test(n) && here.indexOf(n) >= 0 && l.indexOf(n) === i).slice(0, CC.PERS.photos).map((name) => ({ name, at: now }));
      if (!all && b.voice && typeof b.voice === "object") { const v = CC.meOf({ voice: b.voice }) as Row; patch.voice = { who: v.who, type: v.type }; }
      if (!all && b.sample !== undefined) {
        const x = (b.sample || null) as Row | null; if (x && (b.yes !== true || !CC.PERS.sound.test(String(x.name)) || here.indexOf(String(x.name)) < 0)) return out(req, 400, { error: b.yes !== true ? "no_yes" : "bad_request" });
        patch.sample = x ? { name: String(x.name), sec: Math.max(0, Math.min(600, Math.round(Number(x.sec)) || 0)), yes_at: now, at: now } : null;
      }
      const old = CC.meOf(await meRow(me.uid)) as Me;
      /* 29 Dec 2026, night: where it is filmed, and which of the offered voices */
      if (!all && Array.isArray(b.places)) patch.places = (CC.placesOf((b.places as Row[]).map((x) => ({ ...x, photos: (Array.isArray(x?.photos) ? x.photos as unknown[] : []).map(String).filter((n) => here.indexOf(n) >= 0) }))) as Row[]);
      if (!all && typeof b.place === "string" && ((patch.places as Row[] | undefined) || old.places).some((x) => x.id === b.place)) patch.place = b.place;
      if (!all && typeof b.pick === "string") { const v = old.offer?.list.find((x) => x.name === b.pick); if (!v) return out(req, 409, { error: "not_there" }); patch.used = { name: v.name, id: v.id, kind: "fitting", chosen: true, path: v.path, at: now }; patch.offer = null; }
      if (!all && b.others === true && old.offer) patch.offer = { ...old.offer, more: true };
      if (!all && (b.used === null || patch.sample !== undefined || (patch.voice && (patch.voice as Row).who !== old.who))) { patch.used = null; patch.offer = null; }      /* another voice from here on */
      /* 31 Dec 2026: the scan, and the yes or no to the character sheet drawn from it */
      if (!all && (Array.isArray(b.scan) || typeof b.sheet_ok === "boolean" || typeof b.draft === "string")) {
        const sc: Scan = { shots: old.scan?.shots || [], sheet: old.scan?.sheet || null, draft: old.scan?.draft || null };
        if (Array.isArray(b.scan)) sc.shots = ((CC.scanOf({ shots: b.scan }) as Scan | null)?.shots || []).filter((x) => here.indexOf(x.name) >= 0);
        if (typeof b.draft === "string" && CC.SCAN.sheet.test(b.draft) && here.indexOf(b.draft) >= 0) sc.draft = { name: b.draft, notes: sc.draft?.notes || {} };
        if (b.sheet_ok === true) { if (!sc.draft) return out(req, 409, { error: "not_there" }); sc.sheet = sc.draft; sc.draft = null; }
        if (b.sheet_ok === false) { sc.sheet = null; sc.draft = null; }
        patch.scan = sc.shots.length || sc.sheet || sc.draft ? sc : null;
      }
      if (!all && b.talk !== undefined) { patch.talk = b.talk === null ? null : CC.talkOf({ text: b.talk }); if (b.talk !== null && !patch.talk) return out(req, 400, { error: "too_short" }); }   /* pasted by hand, or taken away */
      if (!all && b.axiom !== undefined) { patch.axiom = b.axiom === null ? null : CC.axLook(b.axiom); if (b.axiom !== null && !patch.axiom) return out(req, 400, { error: "bad_request" }); }   /* 1 Jan 2027: their figure and world */
      if (!Object.keys(patch).length) return out(req, 400, { error: "bad_request" });
      const got = CC.meOf(await call("studio_me", { p_uid: me.uid, p_patch: patch })) as Me;
      /* what nothing names any more leaves the store in the same moment */
      if (all || patch.photos || patch.places || patch.sample !== undefined || patch.scan !== undefined) await dropFiles(here.filter((n) => all || (got.photos.indexOf(n) < 0 && got.sample?.name !== n && !got.places.some((x) => x.photos.indexOf(n) >= 0) && (CC.scanNames(got) as string[]).indexOf(n) < 0)).map((n) => dir + n));
      /* a video that waits without a place gets the one that was just added; one that is being made keeps what it has */
      if (patch.places || patch.place) for (const kind of ["food_video", "talk_video"]) { const id = CC.placeFor(got, kind); if (id) await call("studio_job_place", { p_uid: me.uid, p_kind: kind, p_place: id }); }
      return out(req, 200, { ok: true, me: await meState(me.uid) });
    }
    if (b.action === "always_set") return out(req, 200, { ok: true, always: (await call("studio_assistant_always", { p_uid: me.uid, p_on: b.on === true })) === true });
    if (b.action === "job_delete" || b.action === "job_posted") {
      if (typeof b.id !== "string" || !UUID.test(b.id)) return out(req, 400, { error: "bad_request" });
      const at = me.uid + "/" + b.id + "/", gone: string[] = CC.JOB_INPUTS.map((n: string) => at + "in/" + n);
      /* deleted means deleted: the finished video and its pictures leave the store too, not only the row (29 Dec 2026, evening) */
      if (b.action === "job_delete") for (const j of await jobsOf(me.uid)) if (j.id === b.id && Array.isArray(j.files)) for (const f of j.files as Row[]) { const p = String(f?.path || ""); if (p.startsWith(at)) gone.push(p); }
      if (b.action === "job_delete") for (const n of await namesIn(at)) if (gone.indexOf(at + n) < 0) gone.push(at + n);      /* files that were put there and never named */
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
  if (d.door === "pass") return pass(req, d.token, d.act || "", d.name || "");
  if (d.door === "none") return Promise.resolve(gone());
  if (d.door === "work" || d.door === "answer" || d.door === "usage") return keyDoor(req, d.door);
  if (d.door !== "app") return open(req, d.door);
  /* the bare address: a browser asking first, an assistant with its token, the Studio page with a session, or nobody yet */
  if (req.method === "OPTIONS") return Promise.resolve(new Response(null, { status: 204, headers: OPEN }));
  const m = /^Bearer\s+(\S+)$/i.exec(req.headers.get("authorization") || "");
  if (!m && req.headers.get("x-tick")) return hourTick(req);
  if (!m) return Promise.resolve(bare(req));
  return CC.tokenOk(m[1]) ? link(req, m[1], true) : app(req);
});
