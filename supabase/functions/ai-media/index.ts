// ai-media (30 Nov 2026): AI pictures for LOWiSPIKE creators, the first part of Emmanuel's "own Higgsfield":
//   "it would be cool if they have the option to turn that photo into a generated video of themselves cooking their food ... we know
//   how they look like ... There are people who just stand there or sit somewhere with the food in front of them, and then it cuts to a
//   plate ... you see the sweet potato on it, then you see the cheddar on it ... and then it ends with the person taking a bite" and
//   "generate the image of me sitting in the car, looking into the camera, always slightly different clothes".
// The project's Gemini key has image models (no video model), so: still pictures here; the phone turns the food pictures into the
// picture-to-picture video itself. Uses the existing GEMINI_API_KEY secret; the browser never sees it.
//
//   POST {action:"plan", food}                      -> {title, steps:[ingredient, ...]} the order a plate is built (no credit)
//   POST {action:"image", kind:"me"|"food"|"bite", refs:[jpeg base64...], place?, step?, of?, title?, steps?}  -> {image (jpeg base64)}
//        kind "me":   a new 9:16 photo of the person in the references (their own photos) in `place`
//        kind "food": the plate with only the first `step` of `steps` on it (refs: the food photo, then the previous step)
//        kind "bite": the person (refs: their photo, then the finished plate) taking a bite of that food
// Who pays: the owner (public.is_app_owner) is free; everyone else spends 1 credit per picture (public.ai_credits, server-side only).
//
// 27 Dec 2026, Remix ("a video that worked, remade with you and your thing"; DECISIONS.md "27 Dec 2026: Remix"). Every rule (the lists
// the AI may answer from, the limits, the checks, the instructions) is studio/remix-core.js, copied here as remix-core.ts
// (scripts/sync-remix-core.cjs), so the phone and this function judge with one set of rules:
//   POST {action:"remix_read", words:{transcript, onscreen, caption}, lang}  -> {read:{hook, hookKind, why, beats:[{k, what}], voice:{pace, tone[], how}, look, lookSay}}
//        why a video works, from its words only (no video is sent). Too few words -> 400 too_few_words, nothing counted.
//   POST {action:"remix_script", read, thing:{name, gives}, me:{about, bio, niche, samples[]}, lang, src}  -> {scenes:[{beat, act, say}]}  2 to 4 scenes
//        new words on the old shape. The writer is given the shape only, never the video's words; `src` (those words) is used
//        in code alone, to drop a scene that repeats five of them in a row. A scene with a health claim, a rating or an invented
//        number is dropped too; fewer than two good scenes after a second try -> 502 ai_failed.
//        Both: members and the owner only (studio_member_uid), no credits, 40 a day each per person, inside the app's daily stop.
//   Second pass, 27 Dec 2026: remix_read also takes `seen` {sec, timed:[{t, text}], cuts[], energy, frame} (what studio-ai "words" with
//        `watch` noted while it wrote the words down) and answers with seconds per beat, words per second (counted here), cuts, energy
//        and the first picture's set-up in words. remix_script takes `n` (2, 3 or 4 scenes; 2 = about 15 seconds) and also answers
//        {look, lookWhy}: the setting that fits the person's thing. New: {action:"remix_hook", read, thing, me, lang, src, scenes, not}
//        -> {say}: other words for the first scene only (counted as remix-script). image kind "scene" takes `frame` (that set-up, in
//        words; a picture of the other video is never sent or accepted) and, for the look "drama", show:false (no thing, no photo of it).
//   Third pass, 27 Dec 2026 ("Start from a photo", the thing is optional): remix_script and remix_hook take thing:{none:true, name}
//        (only what the video is about; nothing is shown or sold) and `idea` (one sentence of what happens). A read with free:true
//        (no analysed video) may ask for 1 to 4 scenes. image kind "scene" takes show:false for any look: then refs are only the
//        person's own photos. "Continue this clip" is the video action with the earlier clip's last picture; no new action.
//   POST {action:"image", kind:"scene", refs:[the person's own photo(s)..., their thing], nMe, look, act, thing}  -> {image}   1 credit
//        a scene's first picture: an ordinary phone photo of that person with that thing in the chosen look.
//   POST {action:"video", kind:"scene", image, say, act, pace, tone[], lang}  -> {op}   20 credits, as every video
//        the scene from its first picture: the person says `say` (at most 20 words; a health claim or a rating -> 400 claim, nothing taken).
//   27 Dec 2026 (lead's review): every video request may carry `rid` (16 to 40 of a-z0-9, made by the phone and saved before it asks);
//        POST {action:"video_find", rid} -> {op} the person's own job with that name ("" when there is none), so a reloaded page
//        fetches a video that was already paid for (public.ai_jobs.rid, supabase/tx/ai_jobs_rid_20261227.sql).
//   27 Dec 2026 (evening, "one screen, a generator"; DECISIONS.md): the phone asks with one tap now, the actions are the same ones.
//        New in what they take: remix_read's `seen` carries `moves` [{t, what}] (what the body does, in words; nothing about who),
//        kept in the read and given to the script writer scene by scene; remix_script may ask for 1 scene for any video (8 seconds);
//        image kind "scene" takes same:true (the set-up's kind of place is kept: a car stays a car) and prev:true (the last photo is
//        this video's own first picture, so its clips keep their clothes, place and light); video kind "scene" takes `energy`,
//        `moves` [the body's moves for that clip, in words] and silent:true (nobody speaks: `act` says what happens; with neither
//        `act` nor `moves` the picture only comes alive). No picture or frame of another video is sent or accepted, as before.
//        Google refusing the app's key (no billing, no model) answers 503 no_quota or no_model for pictures AND videos alike, with
//        nothing taken; the owner (and only the owner) also gets `detail`, Google's own words, so the screen can say what to switch on.
//   27 Dec 2026 (night, "which model makes it, and your own key"; DECISIONS.md). The list of video models is remix-core (MODELS).
//   POST {action:"models", own?}  -> {models:[{id, provider, name, secs, credits, picture, own}]}   the models that are ON for this
//        person, in the list's order. A model is on when its provider's key is on the server (GEMINI_API_KEY for the app's own road,
//        FAL_KEY for the model marketplace) and the owner has not switched it off (AI_MODELS_OFF: ids with commas between them), or
//        when the person sent their own key for that provider. No key anywhere: not listed. Members and the owner only, like the
//        other Studio texts; it costs nothing and nobody outside is asked.
//   video takes `model` (none: "veo", the app's own road, so nothing changes for anyone who never chooses) and takes THAT model's
//        credits. image kind "scene" takes `model` too: with a marketplace model the first picture is made by the marketplace's
//        picture model (RC.FAL_IMAGE), from the person's own photos only, as before.
//   `own`: {fal: "..."} or {google: "..."}, the person's OWN key for that provider, sent by the phone inside the one request that
//        needs it (models, image, video, video_status). Members and the owner only. With it the request runs on THEIR account and
//        takes 0 credits; the app's key and the app's credits are not touched. The key is used for that one request and nothing
//        else: never stored, never logged, never echoed, never in the job row, and what a provider answers is cleaned of it
//        (RC.noKey) before it goes anywhere. Not shaped like a key, or refused by the provider: 401 own_key. Their account there has
//        no money: 402 own_money. Nothing is taken either way. Never the app's key in place of theirs and never theirs in place of
//        the app's: a job is fetched with the key it was started with (ai_jobs.own), whatever else the request carries.
//   Every video is a row in ai_jobs BEFORE its provider is asked: {op: a short name of ours ("veo/..." or "fal/..."), uid, paid,
//        rid, provider, model, own}. What the provider calls the job (ref) and where its result is (result) are written into the row
//        when the provider has answered (supabase/tx/ai_jobs_provider_20261227.sql). A provider that says no closes the row, and
//        what it held is given back ONCE (only the request that finds the row still running gets it). A row whose provider never
//        answered within JOB_GRACE is closed and given back the same way when the phone asks for it (video_find, video_status).
//        Rows from before that night are named after Google's own job and are fetched as they always were.
// Deploy: the SQL first (ai_jobs_provider_20261227.sql), then functions deploy ai-media (it checks the session itself).
import RC from "./remix-core.ts";
const ORIGINS = [/^https:\/\/therealetm\.github\.io$/, /^https:\/\/(www\.)?lowispike\.com$/, /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/, /^capacitor:\/\/localhost$/];
const IMAGE_MODELS = (Deno.env.get("GEMINI_IMAGE_MODEL") || "gemini-3.1-flash-image,gemini-3.1-flash-image-preview,gemini-2.5-flash-image").split(",").map((s) => s.trim()).filter(Boolean);
const TEXT_MODELS = (Deno.env.get("GEMINI_MODEL") || "gemini-3.5-flash-lite,gemini-3.1-flash-lite,gemini-2.5-flash-lite").split(",").map((s) => s.trim()).filter(Boolean);
const URL0 = Deno.env.get("SUPABASE_URL")!, ANON = Deno.env.get("SUPABASE_ANON_KEY")!, SRK = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const clip = (s: unknown, n: number) => String(s == null ? "" : s).replace(/\u0000/g, "").trim().slice(0, n);
function cors(req: Request): Record<string, string> {
  const o = req.headers.get("origin") || "";
  return { "Access-Control-Allow-Origin": ORIGINS.some((r) => r.test(o)) ? o : "https://therealetm.github.io", "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type", "Access-Control-Allow-Methods": "POST, OPTIONS", Vary: "Origin" };
}
const out = (req: Request, status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { ...cors(req), "Content-Type": "application/json" } });

async function who(req: Request): Promise<{ uid: string; owner: boolean }> {
  const auth = req.headers.get("authorization") || ""; if (!/^Bearer\s+\S+/.test(auth)) return { uid: "", owner: false };
  try {
    const u = await fetch(URL0 + "/auth/v1/user", { headers: { apikey: ANON, Authorization: auth } }); if (!u.ok) return { uid: "", owner: false };
    const j = await u.json(); const uid = typeof j?.id === "string" ? j.id : ""; if (!uid) return { uid: "", owner: false };
    const o = await fetch(URL0 + "/rest/v1/rpc/is_app_owner", { method: "POST", headers: { apikey: ANON, Authorization: auth, "Content-Type": "application/json" }, body: "{}" });
    return { uid, owner: o.ok && (await o.json()) === true };
  } catch (_e) { return { uid: "", owner: false }; }
}
async function pay(uid: string, n: number): Promise<boolean> {
  const r = await fetch(URL0 + "/rest/v1/rpc/ai_credit_take", { method: "POST", headers: { apikey: SRK, Authorization: "Bearer " + SRK, "Content-Type": "application/json" }, body: JSON.stringify({ p_uid: uid, n }) });
  return r.ok && (await r.json()) === true;
}
async function refund(uid: string, n: number) {
  if (!n) return;
  try { await fetch(URL0 + "/rest/v1/rpc/ai_credit_give", { method: "POST", headers: { apikey: SRK, Authorization: "Bearer " + SRK, "Content-Type": "application/json" }, body: JSON.stringify({ p_uid: uid, n }) }); } catch (_e) { /* logged by the database */ }
}
/* the owner is counted in the app's AI usage overview (public.ai_usage) but never stopped */
async function count(subject: string, feature: string) {
  try { await fetch(URL0 + "/rest/v1/rpc/ai_take", { method: "POST", headers: { apikey: SRK, Authorization: "Bearer " + SRK, "Content-Type": "application/json" }, body: JSON.stringify({ p_subject: subject, p_feature: feature, p_user_max: 1_000_000_000, p_global_max: 1_000_000_000 }) }); } catch (_e) { /* counting never blocks */ }
}
/* 9 Dec 2026 (security review): "plan" reads a photo with Gemini and cost nothing to the caller, so a loop of guest accounts could
   run up the bill. It now takes one unit of the person's own daily allowance and of the whole app's daily stop (public.ai_take, the
   same counter as lowi-ai). Anything but "ok" (or the counter not answering) refuses the call. */
const PLAN_DAY = 30, APP_DAY = 400;
async function take(subject: string, feature: string, max: number): Promise<boolean> {
  try { const r = await fetch(URL0 + "/rest/v1/rpc/ai_take", { method: "POST", headers: { apikey: SRK, Authorization: "Bearer " + SRK, "Content-Type": "application/json" }, body: JSON.stringify({ p_subject: subject, p_feature: feature, p_user_max: max, p_global_max: APP_DAY }) }); return r.ok && (await r.json()) === "ok"; } catch (_e) { return false; }
}
/* 27 Dec 2026 (Remix): the two text requests take no credits, so like every other Studio text they are for members, and for everyone
   with an account while the owner's payment lock is off. The database is asked (studio_member_uid, as studio-ai asks it). */
const REMIX_DAY = 40;
async function member(uid: string): Promise<boolean> {
  try { const r = await fetch(URL0 + "/rest/v1/rpc/studio_member_uid", { method: "POST", headers: { apikey: SRK, Authorization: "Bearer " + SRK, "Content-Type": "application/json" }, body: JSON.stringify({ p: uid }) }); return r.ok && (await r.json()) === true; } catch (_e) { return false; }
}
const answer = (j: { candidates?: { content?: { parts?: { text?: string }[] } }[] }) => { try { return JSON.parse(j?.candidates?.[0]?.content?.parts?.map((x) => x.text || "").join("") || "{}"); } catch (_e) { return {}; } };
const b64ok = (s: unknown) => typeof s === "string" && s.length > 100 && s.length < 2_800_000 && /^[A-Za-z0-9+/=]+$/.test(s.slice(0, 200));
function b64of(bytes: Uint8Array): string { let s = ""; for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000)); return btoa(s); }

/* ---------- 27 Dec 2026 (night): which key a request runs on ---------- */
type Me = { uid: string; owner: boolean };
type Way = { provider: string; key: string; own: boolean };
type Stop = { stop: string; status: number };
type Model = { id: string; provider: string; credits: number; fal?: { app: string } };
const appKey = (provider: string) => Deno.env.get(provider === "fal" ? "FAL_KEY" : "GEMINI_API_KEY") || "";
const modelsOff = () => (Deno.env.get("AI_MODELS_OFF") || "").split(",").map((x) => x.trim()).filter(Boolean);
const sentKey = (b: Record<string, unknown>, provider: string) => b.own && typeof b.own === "object" ? (b.own as Record<string, unknown>)[provider] : undefined;
/* With the person's own key for that provider: theirs and only theirs (members and the owner), and nothing of the app's, not its key
   and not its credits. Without one: the app's key, as before. Never one in place of the other: a key that was sent and is no key is
   refused, it does not fall back. `modelId`: a model the owner switched off on the app's key counts as no key there. */
async function wayFor(b: Record<string, unknown>, provider: string, me: Me, modelId = ""): Promise<Way | Stop> {
  const sent = sentKey(b, provider);
  if (sent !== undefined && sent !== null && sent !== "") {
    const key = RC.ownKey(provider, sent); if (!key) return { stop: "own_key", status: 401 };
    if (!me.owner && !(await member(me.uid))) return { stop: "members_only", status: 403 };
    return { provider, key, own: true };
  }
  const key = appKey(provider); if (!key || (modelId && modelsOff().includes(modelId))) return { stop: "not_configured", status: 503 };
  return { provider, key, own: false };
}

/* 27 Dec 2026 (evening): Google says "no" to the app's key in more than one way: 429 with quota or billing in its words (no billing:
   the limit is 0), or 400 / 403 that name billing, the free tier or a precondition. All of them are no_quota, for pictures and for
   videos; anything else at 429 is a busy minute. The error carries Google's own words (`detail`) for the owner's screen, never
   for anyone else. */
function off(status: number, t: string): string {
  const billing = /quota|billing|free[ _]tier|FAILED_PRECONDITION|paid (plan|tier)/i.test(t);
  return status === 429 ? (billing ? "no_quota" : "busy") : (status === 400 || status === 403) && billing ? "no_quota" : "";
}
function said(t: string): string { try { const j = JSON.parse(t); return clip(j?.error?.message || t, 240); } catch (_e) { return clip(t, 240); } }
function refused(code: string, t: string): Error { return Object.assign(new Error(code), { detail: code === "no_quota" ? said(t) : "" }); }
async function gemini(models: string[], parts: unknown[], cfg: Record<string, unknown>, way?: Way) {
  const key = way ? way.key : Deno.env.get("GEMINI_API_KEY") || ""; if (!key) throw new Error("not_configured");   /* way: the key this request runs on (27 Dec 2026, night); none: the app's, as every text request */
  for (const model of models) {
    const r = await fetch("https://generativelanguage.googleapis.com/v1beta/models/" + encodeURIComponent(model) + ":generateContent", {
      method: "POST", headers: { "Content-Type": "application/json", "x-goog-api-key": key }, body: JSON.stringify({ contents: [{ role: "user", parts }], generationConfig: cfg }) });
    if (r.status === 404 || (r.status === 400 && /not found|not supported|unknown model/i.test(await r.clone().text()))) continue;
    if (way && way.own && !r.ok) { const t = await r.text(); throw provNo(way, off(r.status, t) || (googleKeyNo(r.status, t) ? "bad_key" : "ai_failed"), ""); }   /* a person's own key: what Google answers about it is in no log and no answer */
    const no = r.ok ? "" : off(r.status, await r.clone().text()); if (no) throw refused(no, await r.text());   /* no_quota: Google billing is not switched on for the key */
    if (!r.ok) { console.error("gemini", model, r.status, (await r.text()).slice(0, 300)); throw new Error("ai_failed"); }
    return await r.json();
  }
  if (way && way.own) throw provNo(way, "no_model", "");
  throw new Error("no_model");
}
/* ---------- a provider's "no", by whose key it was (27 Dec 2026, night) ---------- */
/* On the app's key: as before; no_quota carries the provider's own words for the owner, cleaned of the key, and a key the provider
   refuses is no_quota too ("this provider is switched off", nothing taken). On a person's own key: own_key (their key was refused) or
   own_money (their account there has no money, no billing or no video model), and not a word of the provider's answer goes on. */
function provNo(way: Way, code: string, t: string): Error {
  if (way.own) return new Error(code === "bad_key" ? "own_key" : code === "no_quota" || code === "no_model" ? "own_money" : code || "ai_failed");
  return refused(code === "bad_key" ? "no_quota" : code || "ai_failed", way.provider === "fal" ? falSaid(t, way) : RC.noKey(t, way.key));
}
/* Google's "no" to the key itself: 401, 403, or 400 with the key in its words */
function googleKeyNo(status: number, t: string): boolean { return status === 401 || status === 403 || (status === 400 && /api[ _]?key|credential|unauthenticated/i.test(t)); }
/* The marketplace's "no" (https://fal.ai/docs/documentation/model-apis/inference/queue and its errors page, read 27 Dec 2026): 401
   the key is wrong or revoked; 403 the key may not do this, or the account is locked; 402, or 403 / 429 that name the balance: no
   money on the account; 429 otherwise: a busy minute. Anything else is not a "no" to the key. */
function falNo(status: number, t: string): string {
  const money = /balance|insufficient|locked|exhausted|top.?up|payment|funds/i.test(t);
  return status === 402 || ((status === 403 || status === 429) && money) ? "no_quota" : status === 401 || status === 403 ? "bad_key" : status === 429 ? "busy" : "";
}
/* the marketplace's own sentence about a request that failed, short and without the key */
function falSaid(t: string, way: Way): string {
  let d: unknown = ""; try { const j = JSON.parse(t); d = Array.isArray(j?.detail) ? (j.detail[0]?.msg || j.detail[0]?.type) : j?.detail || j?.error || j?.error_type; } catch (_e) { d = ""; }
  return clip(RC.noKey(typeof d === "string" ? d : "", way.key), 200);
}
/* ---------- AI video (Veo through the same Gemini key; switches on with Google billing) ---------- */
const VIDEO_PRICE = 20;   /* credits for one 8 s video (a picture is 1) */
let VEO: string[] | null = null;
async function veoModels(key: string, own = false): Promise<string[]> {
  const env = (Deno.env.get("GEMINI_VIDEO_MODEL") || "").split(",").map((x) => x.trim()).filter(Boolean);
  if (env.length) return env;
  if (!own && VEO && VEO.length) return VEO;
  const found: string[] = [];
  try { const r = await fetch("https://generativelanguage.googleapis.com/v1beta/models?pageSize=200", { headers: { "x-goog-api-key": key } }); const j = await r.json();
    (j.models || []).forEach((m: { name: string; supportedGenerationMethods?: string[] }) => { if (/veo/i.test(m.name) && (m.supportedGenerationMethods || []).includes("predictLongRunning")) found.push(m.name.replace(/^models\//, "")); }); } catch (_e) { /* none */ }
  /* the fast ones first (cheaper), newest first */
  found.sort((a, b) => (/fast/.test(b) ? 1 : 0) - (/fast/.test(a) ? 1 : 0) || b.localeCompare(a));
  const list = found.length ? found : ["veo-3.1-fast-generate-preview", "veo-3.0-fast-generate-001"];
  if (!own) VEO = list;   /* what a person's own key can see is asked each time and kept nowhere */
  return list;
}
async function sr(path: string, init: RequestInit = {}) {
  const r = await fetch(URL0 + path, { ...init, headers: { apikey: SRK, Authorization: "Bearer " + SRK, "Content-Type": "application/json", Prefer: "return=representation", ...(init.headers || {}) } });
  const t = await r.text(); if (!r.ok) throw new Error("db " + r.status + " " + t.slice(0, 120)); return t ? JSON.parse(t) : null;
}
/* ---------- 29 Dec 2026: is the app's own maker off? (public.ai_maker_off; only this function reads or writes it) ----------
   When a provider refuses the app's key for a picture or a video (no billing, no model), one row per provider says so, with the
   time. "models" answers the rows of the last two hours as `off`, so the Studio's "Make a video" room knows it before a tap and
   offers a way that works instead of failing. A picture or video that worked takes the row away again; so does the owner's
   "check again". Never a key, a user or a word of the provider's answer in it. A missing table changes nothing. */
async function noteOff(provider: string, what: string) {
  try { await sr("/rest/v1/ai_maker_off?on_conflict=provider", { method: "POST", headers: { Prefer: "resolution=merge-duplicates,return=minimal" },
    body: JSON.stringify({ provider, what, at: new Date().toISOString() }) }); } catch (_e) { /* not there yet */ }
}
async function clearOff(provider: string, onlyAll = false) {
  try { await sr("/rest/v1/ai_maker_off?provider=eq." + encodeURIComponent(provider) + (onlyAll ? "&what=eq.all" : ""), { method: "DELETE", headers: { Prefer: "return=minimal" } }); } catch (_e) { /* not there yet */ }
}
async function offNow(): Promise<{ provider: string; what: string; at: string }[]> {
  try {
    const r = await sr("/rest/v1/ai_maker_off?select=provider,what,at&at=gt." + encodeURIComponent(new Date(Date.now() - RC.LIMITS.offFor).toISOString()));
    return (Array.isArray(r) ? r : []).map((x: Record<string, unknown>) => ({ provider: String(x.provider), what: x.what === "video" ? "video" : "all", at: String(x.at) }));
  } catch (_e) { return []; }
}
/* ---------- video jobs (public.ai_jobs; only this function reads or writes it) ---------- */
const JOB_GRACE = 180_000;   /* ms: a row whose provider never answered the request that started it is closed and given back after this */
const JOB_OLD = 2 * 3_600_000;   /* ms: a running job on the app's key that still cannot be asked about after this is closed and given back (the marketplace keeps a result for about an hour) */
/* close a running job ONCE: only the request that finds the row still running gets it back, and with it what the row held */
async function closeJob(op: string, state: "done" | "failed"): Promise<{ uid: string; paid: number } | null> {
  const rows = await sr("/rest/v1/ai_jobs?op=eq." + encodeURIComponent(op) + "&state=eq.running", { method: "PATCH", body: JSON.stringify({ state }) });
  return rows && rows[0] ? rows[0] : null;
}
/* a video that did not come: its row is closed and its credits go back, once (a job on the person's own key held none) */
async function failJob(op: string) { const job = await closeJob(op, "failed"); if (job) await refund(job.uid, job.paid); }
type Started = { ref: string; result: string };
type End = { wait?: boolean; failed?: boolean; why?: string; file?: string; auth?: boolean };
/* Veo through a Google key: the first model that takes the request names the job */
async function veoStart(prompt: string, image: string, way: Way): Promise<Started> {
  let op = "", lastErr = "", lastWhy = "";
  for (const model of await veoModels(way.key, way.own)) {
    const r = await fetch("https://generativelanguage.googleapis.com/v1beta/models/" + encodeURIComponent(model) + ":predictLongRunning", { method: "POST", headers: { "Content-Type": "application/json", "x-goog-api-key": way.key },
      body: JSON.stringify({ instances: [{ prompt, image: { bytesBase64Encoded: image, mimeType: "image/jpeg" } }], parameters: { aspectRatio: "9:16" } }) });
    const t = await r.text();
    if (r.status === 404 || (r.status === 400 && /not found|not supported|unknown model/i.test(t))) { lastErr = "no_model"; continue; }
    const no = r.ok ? "" : off(r.status, t); if (no) { lastErr = no; lastWhy = t; break; }   /* the same answer as for a picture */
    if (!r.ok && way.own) { lastErr = googleKeyNo(r.status, t) ? "bad_key" : "ai_failed"; break; }   /* a person's own key: nothing of it in a log */
    if (!r.ok) { console.error("veo", model, r.status, t.slice(0, 300)); lastErr = "ai_failed"; break; }
    op = (JSON.parse(t) || {}).name || ""; break;
  }
  if (!op && way.own) throw provNo(way, lastErr || "ai_failed", "");
  if (!op) throw refused(lastErr || "ai_failed", lastWhy);
  if (!/^[A-Za-z0-9/_.-]{3,300}$/.test(op)) throw new Error("ai_failed");
  return { ref: op, result: "" };
}
/* where a Veo job stands: {wait} | {failed, why} | {file: where the video is, fetched with the same key} */
async function veoEnd(ref: string, way: Way): Promise<End> {
  const r = await fetch("https://generativelanguage.googleapis.com/v1beta/" + ref, { headers: { "x-goog-api-key": way.key } }); const t = await r.text();
  if (way.own && !r.ok && googleKeyNo(r.status, t)) throw new Error("own_key");
  let j: Record<string, any> = {}; try { j = JSON.parse(t) || {}; } catch (_e) { j = {}; }
  if (!j.done) return { wait: true };
  const uri = j?.response?.generateVideoResponse?.generatedSamples?.[0]?.video?.uri || "";
  if (j.error || !uri) return { failed: true, why: RC.noKey(String(j?.error?.message || j?.response?.generateVideoResponse?.raiMediaFilteredReasons?.[0] || ""), way.key) };
  return { file: String(uri), auth: true };
}
/* A marketplace model (queue: https://fal.ai/docs/documentation/model-apis/inference/queue, read 27 Dec 2026, and the marketplace's
   own client package): the request goes into the model's queue with "Authorization: Key ..."; the answer names the job and gives the
   addresses to ask about it (status_url) and to fetch its result (response_url). Those addresses are kept as they came, never built
   here, and a key is only ever sent to the marketplace's own hosts (RC.falUrl). */
async function falStart(m: Model, prompt: string, image: string, way: Way): Promise<Started> {
  const r = await fetch("https://queue.fal.run/" + m.fal!.app, { method: "POST", headers: { Authorization: "Key " + way.key, "Content-Type": "application/json" }, body: JSON.stringify(RC.falInput(m, prompt, image)) });
  const t = await r.text();
  if (!r.ok) { const no = falNo(r.status, t); if (!no && !way.own) console.error("fal", m.id, r.status, RC.noKey(t, way.key).slice(0, 300)); throw provNo(way, no || "ai_failed", t); }
  let j: Record<string, unknown> = {}; try { j = JSON.parse(t) || {}; } catch (_e) { j = {}; }
  const ref = RC.falUrl(j.status_url), result = RC.falUrl(j.response_url);
  if (!ref || !result) throw new Error("ai_failed");
  return { ref, result };
}
/* an answer that says nothing about the job itself: the key is refused or the account is empty (said so; the job stays as it is),
   the job is not known there any more (404: nobody can fetch it, so it is closed), anything else: asked again later */
function falAway(status: number, t: string, way: Way): End {
  if (status === 404) return { failed: true, why: "" };
  const no = falNo(status, t); if (no === "bad_key" || no === "no_quota") throw provNo(way, no, t);
  return { wait: true };
}
/* where a marketplace job stands. Its status is IN_QUEUE, IN_PROGRESS or COMPLETED, and a request that FAILED is COMPLETED too, so
   the result is read: the model's answer with the video's address, or the marketplace's error ({detail, error_type}; 422 with a
   list). A result is kept there for about an hour. */
async function falEnd(job: { result?: string }, ref: string, way: Way): Promise<End> {
  const su = RC.falUrl(ref), ru = RC.falUrl(job.result); if (!su || !ru) return { failed: true, why: "" };
  const head = { Authorization: "Key " + way.key };
  const s = await fetch(su, { headers: head }); const st = await s.text();
  if (!s.ok) return falAway(s.status, st, way);
  let sj: Record<string, unknown> = {}; try { sj = JSON.parse(st) || {}; } catch (_e) { sj = {}; }
  if (sj.status !== "COMPLETED") return { wait: true };
  const r = await fetch(ru, { headers: head }); const rt = await r.text();
  let rj: Record<string, any> = {}, json = true; try { rj = JSON.parse(rt) || {}; } catch (_e) { rj = {}; json = false; }
  if (!r.ok) {
    if (r.status === 401 || r.status === 403 || r.status === 404 || r.status === 429) return falAway(r.status, rt, way);
    /* the marketplace's error for a request that failed; an answer that is not one of its own (a gateway's hiccup) is asked again */
    return r.status === 422 || (json && (rj.detail !== undefined || rj.error_type !== undefined || sj.error !== undefined)) ? { failed: true, why: falSaid(rt, way) } : { wait: true };
  }
  const file = RC.fileUrl(rj?.video?.url);
  return file ? { file } : { failed: true, why: falSaid(rt, way) };
}
/* a first picture from the marketplace's picture model (RC.FAL_IMAGE; its "edit" road keeps the face of the photos it is given):
   asked and answered in one request, the picture inside the answer (sync_mode: it is not kept in the account's history there).
   Should it come as an address all the same, the file is fetched here, never by the phone. null: no picture came. */
async function falImage(prompt: string, refs: string[], way: Way): Promise<{ data: string; mime: string } | null> {
  const r = await fetch("https://fal.run/" + RC.FAL_IMAGE.app, { method: "POST", headers: { Authorization: "Key " + way.key, "Content-Type": "application/json" }, body: JSON.stringify(RC.falImageInput(prompt, refs)) });
  const t = await r.text();
  if (!r.ok) { const no = falNo(r.status, t); if (no) throw provNo(way, no, t); if (!way.own) console.error("fal", "image", r.status, RC.noKey(t, way.key).slice(0, 300)); return null; }
  let j: Record<string, any> = {}; try { j = JSON.parse(t) || {}; } catch (_e) { j = {}; }
  const u = String(j?.images?.[0]?.url || ""), m = /^data:(image\/[a-z0-9.+-]+);base64,([A-Za-z0-9+/=]+)$/i.exec(u);
  if (m) return { data: m[2], mime: m[1] };
  const f = RC.fileUrl(u); if (!f) return null;
  const v = await fetch(f); if (!v.ok) return null;
  return { data: b64of(new Uint8Array(await v.arrayBuffer())), mime: clip(v.headers.get("content-type") || j?.images?.[0]?.content_type, 40) || "image/jpeg" };
}
const PLAN = { type: "OBJECT", properties: { title: { type: "STRING" }, steps: { type: "ARRAY", items: { type: "STRING" } } }, required: ["steps"] };
/* 29 Dec 2026 (Food video made on the phone, studio/food-video.js): with spots:true the reader also says where each part is in the
   picture, so the chalk arrow's tip sits on it. Places that do not fit the parts one to one are left out (the phone then draws no arrows). */
const PLAN_SPOTS = { type: "OBJECT", properties: { title: { type: "STRING" }, steps: { type: "ARRAY", items: { type: "STRING" } }, places: { type: "ARRAY", items: { type: "OBJECT", properties: { x: { type: "INTEGER" }, y: { type: "INTEGER" } }, required: ["x", "y"] } }, box: { type: "OBJECT", properties: { left: { type: "INTEGER" }, top: { type: "INTEGER" }, right: { type: "INTEGER" }, bottom: { type: "INTEGER" } }, required: ["left", "top", "right", "bottom"] } }, required: ["steps", "places"] };
function planSpots(places: unknown, n: number) {
  if (!Array.isArray(places) || places.length !== n || !n) return null;
  /* the reader counts a picture from 0 to 1000 (its own habit, so it is asked that way); the phone gets 0 to 1 */
  const out = places.map((p) => ({ x: Math.round(Number(p?.x)) / 1000, y: Math.round(Number(p?.y)) / 1000 }));
  return out.every((p) => Number.isFinite(p.x) && Number.isFinite(p.y) && p.x >= 0 && p.x <= 1 && p.y >= 0 && p.y <= 1) ? out : null;
}
/* 29 Dec 2026 (the food fills the frame): the reader also says which box holds the food and its dishes, so a screenshot's phone bars,
   a wall or an empty counter are cut away on the phone. A box that is not inside the picture, or that keeps less than a quarter of
   a side, is left out: the phone then shows the whole picture as before. */
function planBox(v: unknown) {
  const o = (v && typeof v === "object" ? v : {}) as Record<string, unknown>, n = (k: string) => Math.round(Number(o[k])) / 1000;
  const x0 = n("left"), y0 = n("top"), x1 = n("right"), y1 = n("bottom");
  if (![x0, y0, x1, y1].every((q) => Number.isFinite(q) && q >= 0 && q <= 1)) return null;
  return x1 - x0 >= 0.25 && y1 - y0 >= 0.25 ? { x0, y0, x1, y1 } : null;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors(req) });
  if (req.method !== "POST") return out(req, 405, { error: "method" });
  const o = req.headers.get("origin") || ""; if (o && !ORIGINS.some((r) => r.test(o))) return out(req, 403, { error: "origin" });
  let b: Record<string, unknown> = {}; try { b = await req.json(); } catch (_e) { return out(req, 400, { error: "bad_request" }); }
  const me = await who(req); if (!me.uid) return out(req, 401, { error: "sign_in" });
  let paid = 0;
  try {
    if (b.action === "plan") {
      if (!b64ok(b.food)) return out(req, 400, { error: "bad_request" });
      if (me.owner) await count("owner", "media-plan"); else if (!(await take(me.uid, "media-plan", PLAN_DAY))) return out(req, 429, { error: "limit" });
      /* 29 Dec 2026: the names in the person's language (they are written on the video and spoken); and a reading with places that
         comes back broken is asked once more without them, so the video still gets its labels. */
      const tongue = b.lang === "de" ? " Write the title and the parts in German." : b.lang === "es" ? " Write the title and the parts in Spanish." : " Write the title and the parts in English.";
      const read = async (withPlaces: boolean, again = false) => {
        const j = await gemini(TEXT_MODELS, [{ inlineData: { mimeType: "image/jpeg", data: b.food } }, { text: "Look at this meal. Name it in a few words (`title`) and list its visible parts in the order a cook would put them on the plate, bottom layer first, 3 to 6 parts, one to three words and at most 24 letters each, one food per part (`steps`). Only food you can see." + tongue + (withPlaces ? " For each part also give the point in the middle of it in the picture (`places`, one per part, in the same order): x from 0 (left edge) to 1000 (right edge), y from 0 (top edge) to 1000 (bottom edge), whole numbers. Also give the box that holds all the food and its dishes (`box`: left, top, right, bottom, on the same 0 to 1000 scale); leave out phone bars, app buttons, borders, walls and empty counter." : "") + " Return JSON." }],
          { temperature: again ? 0 : 0.2, maxOutputTokens: withPlaces ? (again ? 4000 : 2000) : 800, responseMimeType: "application/json", responseSchema: withPlaces ? PLAN_SPOTS : PLAN });
        return JSON.parse(j?.candidates?.[0]?.content?.parts?.map((x: { text?: string }) => x.text || "").join("") || "{}");
      };
      let p: Record<string, any> = {};
      /* 29 Dec 2026 (found using the live app): a reading with places came back without them now and then, and the video then had
         labels without arrows and the photo uncut. It is asked a second time (calmer, with more room) before the places are given up. */
      const whole = (q: Record<string, any>) => Array.isArray(q.steps) && q.steps.length > 0 && !!planSpots(q.places, q.steps.length);
      if (b.spots === true) {
        try { p = await read(true); } catch (_e) { p = {}; }
        if (!whole(p)) { let p2: Record<string, any> = {}; try { p2 = await read(true, true); } catch (_e) { p2 = {}; } if (whole(p2) || !Array.isArray(p.steps) || !p.steps.length) p = p2; }
        if (!Array.isArray(p.steps) || !p.steps.length) p = await read(false);
      } else p = await read(false);
      const rawSteps = Array.isArray(p.steps) ? p.steps : [], steps = rawSteps.map((x: unknown) => clip(x, 40)).filter(Boolean).slice(0, 6);
      if (!steps.length) return out(req, 502, { error: "ai_failed" });
      const spots = b.spots === true && steps.length === rawSteps.length ? planSpots(p.places, steps.length) : null;
      const box = b.spots === true ? planBox(p.box) : null;
      return out(req, 200, { ok: true, title: clip(p.title, 80), steps, ...(spots ? { spots } : {}), ...(box ? { box } : {}) });
    }
    /* 27 Dec 2026 (Remix): why a video works, and new words on its shape. Text only; counted before the AI is asked. */
    if (b.action === "remix_read" || b.action === "remix_script" || b.action === "remix_hook") {
      const read = b.action === "remix_read", hook = b.action === "remix_hook", v = read ? RC.inRead(b) : hook ? RC.inHook(b) : RC.inScript(b), feature = read ? "remix-read" : "remix-script";
      if (!v) return out(req, 400, { error: read ? "too_few_words" : "bad_request" });
      if (me.owner) await count("owner", feature);
      else { if (!(await member(me.uid))) return out(req, 403, { error: "members_only" }); if (!(await take(me.uid, feature, REMIX_DAY))) return out(req, 429, { error: "limit" }); }
      if (read) {
        const got = RC.cleanRead(answer(await gemini(TEXT_MODELS, [{ text: RC.readPrompt(v) }], { temperature: 0.3, maxOutputTokens: 1500, responseMimeType: "application/json", responseSchema: RC.READ_SCHEMA })), v.words, v.seen);
        if (!got) throw new Error("ai_failed");
        return out(req, 200, { ok: true, read: got });
      }
      if (hook) {   /* another hook: the first scene's words only; two tries, then it says so */
        for (let i = 0; i < 2; i++) {
          const say = RC.cleanHook(answer(await gemini(TEXT_MODELS, [{ text: RC.hookPrompt({ read: v.read, thing: v.thing, me: v.me, lang: v.lang, scenes: v.scenes, not: v.not, idea: v.idea }) }], { temperature: 1, maxOutputTokens: 300, responseMimeType: "application/json", responseSchema: RC.HOOK_SCHEMA })), { src: v.src, own: v.own, not: v.not });
          if (say) return out(req, 200, { ok: true, say });
        }
        throw new Error("ai_failed");
      }
      /* 29 Dec 2026: "The same words, in my language": what is said in the video the person chose, translated faithfully and split
         into scenes. Their own choice, so the copy check is not run; the health and claims checks are (RC.cleanScenes). */
      if ((v as { mode?: string }).mode === "same") {
        for (let i = 0; i < 2; i++) {
          const got = RC.cleanScenes(answer(await gemini(TEXT_MODELS, [{ text: RC.samePrompt({ said: (v as { said?: string }).said, lang: v.lang, n: v.n, read: v.read }) }], { temperature: i ? 0.5 : 0.2, maxOutputTokens: 2000, responseMimeType: "application/json", responseSchema: RC.SCRIPT_SCHEMA })), { own: v.thing.name, min: v.min, none: true });
          if (got) return out(req, 200, { ok: true, scenes: got.scenes, look: got.look, lookWhy: got.lookWhy, same: true });
        }
        throw new Error("ai_failed");
      }
      /* the writer gets the shape, the person's thing and their style. v.src (the analysed video's words) and v.own are for the checks in code only. */
      for (let i = 0; i < 2; i++) {
        const got = RC.cleanScenes(answer(await gemini(TEXT_MODELS, [{ text: RC.scriptPrompt({ read: v.read, thing: v.thing, me: v.me, lang: v.lang, n: v.n, idea: v.idea }) }], { temperature: i ? 1 : 0.8, maxOutputTokens: 2000, responseMimeType: "application/json", responseSchema: RC.SCRIPT_SCHEMA })), { src: v.src, own: v.own, min: v.min, none: v.thing.none === true });
        if (got) return out(req, 200, { ok: true, scenes: got.scenes, look: got.look, lookWhy: got.lookWhy });
      }
      throw new Error("ai_failed");
    }
    if (b.action === "image") {
      const kind = String(b.kind || ""), refs = (Array.isArray(b.refs) ? b.refs : []).filter(b64ok).slice(0, 3);
      if (!/^(me|food|bite|scene)$/.test(kind) || !refs.length) return out(req, 400, { error: "bad_request" });
      /* 27 Dec 2026 (Remix): a scene's first picture. Its look, its action and the number of photos are checked before a credit is taken. */
      const frame = kind === "scene" ? RC.inFrame(b, refs.length) : null; if (kind === "scene" && !frame) return out(req, 400, { error: "bad_request" });
      /* 27 Dec 2026 (night): a scene's first picture is made where its video will be made (`model`: none named is the app's own
         road), on the app's key or on the person's own. Decided before a credit is taken: no key there is 503 not_configured, a key
         of the person's own that is no key is 401 own_key. On their own key nothing is taken; the owner pays nothing. */
      const vm: Model | null = kind === "scene" ? RC.modelOf(b.model) : RC.modelOf(""); if (!vm) return out(req, 400, { error: "bad_request" });
      const way = await wayFor(b, vm.provider, me, kind === "scene" ? vm.id : ""); if ("stop" in way) return out(req, way.status, { error: way.stop });
      const cost = way.own || me.owner ? 0 : RC.picCredits(way.provider);
      if (cost) { if (!(await pay(me.uid, cost))) return out(req, 402, { error: "credits" }); paid = cost; }
      await count(me.owner ? "owner" : me.uid, "image_" + kind);
      const steps = (Array.isArray(b.steps) ? b.steps : []).map((x: unknown) => clip(x, 40)).filter(Boolean).slice(0, 6), step = Math.max(1, Math.min(steps.length || 1, Number(b.step) || 1));
      const title = clip(b.title, 80) || "the meal";
      const text = frame ? [RC.framePrompt(frame)] : kind === "me" ? [
        "Make a new photo of the same person as in the reference photo(s): the same face, skin tone, hair, body and age; they must clearly be the same person.",
        "Setting: " + (clip(b.place, 300) || "sitting in the driver's seat of their car, daylight") + ".",
        "Vertical 9:16 phone selfie for a talking video: they look straight into the camera, head and shoulders, natural light, realistic photo (not a drawing), a little different clothes than in the reference.",
        "No text, no logos, no watermark.",
      ] : kind === "food" ? [
        "Food photo, top-down or 45 degrees, vertical 9:16, the same plate, table, light and style as the reference photo of " + title + ".",
        step <= 1 && steps.length ? "Show the plate with ONLY: " + steps[0] + ". Nothing else on the plate yet." : "Show the plate with ONLY these parts on it: " + steps.slice(0, step).join(", ") + ". The newest part (" + steps[step - 1] + ") was just added on top. Everything else on the plate stays exactly as in the second reference photo.",
        "Realistic, appetising, no hands, no text, no logos.",
      ] : [
        "Vertical 9:16 realistic phone video still: the person from the first reference photo (same face, skin tone, hair, body and age) sits at a table and takes a happy first bite of the meal in the second reference photo (" + title + "). The plate is in front of them. Natural light, no text, no logos.",
      ];
      if (way.provider === "fal") {   /* the marketplace's picture model: the same instructions, the same photos, nothing else */
        const pic = await falImage(text.join("\n"), refs, way);
        if (!pic) { await refund(me.uid, paid); paid = 0; return out(req, 502, { error: "no_image" }); }
        if (!way.own) await clearOff("fal", true);
        return out(req, 200, { ok: true, image: pic.data, mime: pic.mime });
      }
      const j = await gemini(IMAGE_MODELS, refs.map((d: string) => ({ inlineData: { mimeType: "image/jpeg", data: d } })).concat([{ text: text.join("\n") }]),
        { responseModalities: ["IMAGE"], imageConfig: { aspectRatio: "9:16" } }, way);
      const part = (j?.candidates?.[0]?.content?.parts || []).find((p: { inlineData?: { data?: string } }) => p.inlineData && p.inlineData.data);
      if (!part) { await refund(me.uid, paid); paid = 0; return out(req, 502, { error: "no_image", detail: clip(j?.candidates?.[0]?.finishReason || j?.promptFeedback?.blockReason, 60) }); }
      if (!way.own) await clearOff("google", true);   /* the app's key made a picture: it is not off */
      return out(req, 200, { ok: true, image: part.inlineData.data, mime: part.inlineData.mimeType || "image/png" });
    }
    /* 30 Nov 2026 (Emmanuel: "turn that same image into a video then, a B-roll, and ... into a talking video"): an 8 s vertical video from
       a picture: "broll" = the person in the picture moves naturally (what `prompt` says); "talk" = they look into the camera and say `lines` */
    if (b.action === "video") {
      const kind = String(b.kind || ""); if (!/^(broll|talk|food|scene)$/.test(kind) || !b64ok(b.image)) return out(req, 400, { error: "bad_request" });
      /* 27 Dec 2026 (Remix): a scene from its first picture. The words the person says are checked before a credit is taken:
         at most 20 words, and no health claim or rating (the person may have changed what the AI wrote). */
      const scene = kind === "scene" ? RC.inClip(b) : null; if (scene && !scene.ok) return out(req, 400, { error: scene.error });
      /* 27 Dec 2026 (night): which model makes it (none named: the app's own road, as before) and on whose key. All of it is
         decided before a credit is taken: no key for that provider is 503 not_configured, a key of the person's own that is no key
         is 401 own_key. On their own key nothing is taken; the owner pays nothing; everyone else pays that model's price. */
      const m: Model | null = RC.modelOf(b.model); if (!m) return out(req, 400, { error: "bad_request" });
      const way = await wayFor(b, m.provider, me, m.id); if ("stop" in way) return out(req, way.status, { error: way.stop });
      const price = way.own || me.owner ? 0 : m.credits;
      if (price) { if (!(await pay(me.uid, price))) return out(req, 402, { error: "credits" }); paid = price; }
      await count(me.owner ? "owner" : me.uid, "video_" + kind);
      const lines = clip(b.lines, 400), what = clip(b.prompt, 300);
      const prompt = scene ? RC.clipPrompt(scene.ok) : kind === "talk" ? "A realistic vertical phone selfie video. The person in the picture looks into the camera and says, in a natural, relaxed voice, in the language of the words: \"" + lines + "\". Realistic lip movement and small natural head movements, the same place, clothes and light as the picture. No music, no captions, no text on screen."
        : kind === "food" ? "A realistic vertical food video made from this picture: " + (what || "slow push-in on the plate, steam rising, appetising light") + ". No hands unless asked, no text."
        : "A realistic vertical phone video made from this picture of the same person: " + (what || "they sit relaxed and look around, then into the camera, natural small movements") + ". Handheld phone feel, the same face, clothes and light. No text, no music.";
      /* 27 Dec 2026: `rid` is the request's own name, made by the phone before it asks, so a page that was reloaded while this request
         was on its way finds its job again (video_find) instead of paying twice (supabase/tx/ai_jobs_rid_20261227.sql) */
      const rid = /^[a-z0-9]{16,40}$/.test(String(b.rid || "")) ? String(b.rid) : "";
      /* 27 Dec 2026 (night): the job is written down BEFORE its provider is asked, under a short name of ours, so a request that dies
         on its way leaves a row that still holds what was taken and that the phone finds by `rid`. Never a key in it. */
      const op = (m.provider === "fal" ? "fal/" : "veo/") + crypto.randomUUID().replace(/-/g, "");
      await sr("/rest/v1/ai_jobs", { method: "POST", body: JSON.stringify(Object.assign({ op, uid: me.uid, paid, provider: m.provider, model: m.id, own: way.own }, rid ? { rid } : {})) }); paid = 0;   /* from here the job holds the credits */
      let got: Started;
      try { got = m.provider === "fal" ? await falStart(m, prompt, String(b.image), way) : await veoStart(prompt, String(b.image), way); }
      catch (e) { try { await failJob(op); } catch (_e) { /* the row is closed when the phone asks for it */ } throw e; }   /* the provider said no: nothing stays taken */
      if (!way.own) await clearOff(m.provider);   /* the app's key started a video: it is not off */
      const kept = await sr("/rest/v1/ai_jobs?op=eq." + encodeURIComponent(op) + "&state=eq.running", { method: "PATCH", body: JSON.stringify({ ref: got.ref, result: got.result || null }) });
      if (!kept || !kept.length) throw new Error("ai_failed");   /* it was closed and given back in the meantime */
      return out(req, 200, { ok: true, op });
    }
    if (b.action === "video_find") {   /* the person's own job by the name their phone gave the request; nothing else is told */
      const rid = String(b.rid || ""); if (!/^[a-z0-9]{16,40}$/.test(rid)) return out(req, 400, { error: "bad_request" });
      const rows = await sr("/rest/v1/ai_jobs?select=op&uid=eq." + encodeURIComponent(me.uid) + "&rid=eq." + rid + "&limit=1");
      return out(req, 200, { ok: true, op: (rows && rows[0] && rows[0].op) || "" });
    }
    if (b.action === "video_status") {
      const op = clip(b.op, 300); if (!/^[A-Za-z0-9/_.-]+$/.test(op)) return out(req, 400, { error: "bad_request" });
      const rows = await sr("/rest/v1/ai_jobs?select=*&op=eq." + encodeURIComponent(op)); const job = rows && rows[0];
      if (!job || job.uid !== me.uid) return out(req, 404, { error: "not_found" });
      if (job.state === "failed") return out(req, 200, { ok: true, done: true, failed: true });   /* closed before: what it held went back then */
      /* 27 Dec 2026 (night): the key the job was started with, and no other. On the person's own key the phone sends it again
         (missing or no key: 401 own_key, and the job stays as it is); else the app's, whatever the request carries. */
      const provider = job.provider === "fal" ? "fal" : "google";
      let way: Way;
      if (job.own === true) { const key = RC.ownKey(provider, sentKey(b, provider)); if (!key) return out(req, 401, { error: "own_key" }); way = { provider, key, own: true }; }
      else way = { provider, key: appKey(provider), own: false };
      /* the app's key for that provider is not on the server any more: nobody can fetch this video, so nothing stays taken */
      if (!way.key) { await failJob(op); return out(req, 200, { ok: true, done: true, failed: true }); }
      /* rows since that night carry what the provider calls the job (ref); a row from before is named after Google's own job */
      const ref = job.provider ? String(job.ref || "") : op;
      if (!ref) {   /* the provider has not answered the request that started it: wait a little, then nothing stays taken */
        if (Date.now() - Date.parse(String(job.created_at)) < JOB_GRACE) return out(req, 200, { ok: true, done: false });
        await failJob(op); return out(req, 200, { ok: true, done: true, failed: true });
      }
      let end: End;
      try { end = provider === "fal" ? await falEnd(job, ref, way) : await veoEnd(ref, way); }
      catch (e) {   /* the provider cannot be asked (the app's key is refused there): said as it is, and after JOB_OLD nothing stays taken */
        if (way.own || Date.now() - Date.parse(String(job.created_at)) < JOB_OLD) throw e;
        await failJob(op); return out(req, 200, { ok: true, done: true, failed: true });
      }
      if (end.wait) return out(req, 200, { ok: true, done: false });
      if (end.failed || !end.file) { await failJob(op); return out(req, 200, { ok: true, done: true, failed: true, why: clip(end.why, 200) }); }
      /* the finished file is fetched HERE and handed to the phone as it always was: the phone never gets a provider's address.
         Google's file needs the key; the marketplace's does not, and no key is sent to it. */
      const v = await fetch(end.file, end.auth && /^https:\/\/([a-z0-9-]+\.)*googleapis\.com\//i.test(end.file) ? { headers: { "x-goog-api-key": way.key } } : {}); if (!v.ok) return out(req, 502, { error: "download" });
      const bytes = new Uint8Array(await v.arrayBuffer()); if (!bytes.length || bytes.length > 60_000_000) return out(req, 502, { error: "download" });
      await closeJob(op, "done");
      return out(req, 200, { ok: true, done: true, video: b64of(bytes), mime: "video/mp4" });
    }
    /* 27 Dec 2026 (night): which models are on for this person; nothing is asked outside and nothing is taken */
    if (b.action === "models") {
      if (!me.owner && !(await member(me.uid))) return out(req, 403, { error: "members_only" });
      const have = (p: string) => RC.ownKey(p, sentKey(b, p)) ? "own" : appKey(p) ? "app" : "";
      if (b.recheck === true && me.owner) { await clearOff("google"); await clearOff("fal"); }   /* the owner switched it on: forget what was seen */
      return out(req, 200, { ok: true, models: RC.modelsOn({ google: have("google"), fal: have("fal") }, modelsOff()), off: await offNow() });
    }
    if (b.action === "credits") {
      const r = await sr("/rest/v1/ai_credits?select=credits&uid=eq." + me.uid);
      return out(req, 200, { ok: true, owner: me.owner, credits: (r && r[0] && r[0].credits) || 0, picture: 1, video: VIDEO_PRICE });
    }
    return out(req, 400, { error: "bad_action" });
  } catch (e) {
    await refund(me.uid, paid);
    const msg = String((e as Error).message || e), offKey = msg === "not_configured" || msg === "no_quota" || msg === "no_model";
    /* 27 Dec 2026 (night): the person's own key was refused (401), or their account at the provider is empty (402): nothing of the
       app's was used and nothing was taken; not a word of the provider's answer is passed on */
    if (msg === "own_key" || msg === "own_money") return out(req, msg === "own_key" ? 401 : 402, { error: msg });
    /* 29 Dec 2026: the app's key was refused for a picture or a video: remembered (noteOff), so the room offers another way next time */
    if ((msg === "no_quota" || msg === "no_model") && !b.own && (b.action === "image" || b.action === "video")) {
      const pm = RC.modelOf(b.action === "image" && b.kind !== "scene" ? "" : b.model);
      await noteOff(pm && pm.provider === "fal" ? "fal" : "google", b.action === "video" ? "video" : "all");
    }
    /* a request that carried a key of the person's own answers with one of the plain reasons only, never with a sentence something threw */
    if (b.own && !/^[a-z_]{2,24}$/.test(msg)) return out(req, 502, { error: "ai_failed" });
    /* nothing was taken (refund above). The owner also reads what Google said, so the screen can name what to switch on. */
    const detail = me.owner && offKey ? String((e as { detail?: string }).detail || "") : "";
    return out(req, msg === "busy" ? 429 : offKey ? 503 : 502, detail ? { error: msg, detail } : { error: msg });
  }
});
