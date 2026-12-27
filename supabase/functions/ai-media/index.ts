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
// Deploy: functions deploy ai-media (it checks the session itself).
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
async function gemini(models: string[], parts: unknown[], cfg: Record<string, unknown>) {
  const key = Deno.env.get("GEMINI_API_KEY") || ""; if (!key) throw new Error("not_configured");
  for (const model of models) {
    const r = await fetch("https://generativelanguage.googleapis.com/v1beta/models/" + encodeURIComponent(model) + ":generateContent", {
      method: "POST", headers: { "Content-Type": "application/json", "x-goog-api-key": key }, body: JSON.stringify({ contents: [{ role: "user", parts }], generationConfig: cfg }) });
    if (r.status === 404 || (r.status === 400 && /not found|not supported|unknown model/i.test(await r.clone().text()))) continue;
    const no = r.ok ? "" : off(r.status, await r.clone().text()); if (no) throw refused(no, await r.text());   /* no_quota: Google billing is not switched on for the key */
    if (!r.ok) { console.error("gemini", model, r.status, (await r.text()).slice(0, 300)); throw new Error("ai_failed"); }
    return await r.json();
  }
  throw new Error("no_model");
}
/* ---------- AI video (Veo through the same Gemini key; switches on with Google billing) ---------- */
const VIDEO_PRICE = 20;   /* credits for one 8 s video (a picture is 1) */
let VEO: string[] | null = null;
async function veoModels(key: string): Promise<string[]> {
  const env = (Deno.env.get("GEMINI_VIDEO_MODEL") || "").split(",").map((x) => x.trim()).filter(Boolean);
  if (env.length) return env;
  if (VEO && VEO.length) return VEO;
  const found: string[] = [];
  try { const r = await fetch("https://generativelanguage.googleapis.com/v1beta/models?pageSize=200", { headers: { "x-goog-api-key": key } }); const j = await r.json();
    (j.models || []).forEach((m: { name: string; supportedGenerationMethods?: string[] }) => { if (/veo/i.test(m.name) && (m.supportedGenerationMethods || []).includes("predictLongRunning")) found.push(m.name.replace(/^models\//, "")); }); } catch (_e) { /* none */ }
  /* the fast ones first (cheaper), newest first */
  found.sort((a, b) => (/fast/.test(b) ? 1 : 0) - (/fast/.test(a) ? 1 : 0) || b.localeCompare(a));
  VEO = found.length ? found : ["veo-3.1-fast-generate-preview", "veo-3.0-fast-generate-001"];
  return VEO;
}
async function sr(path: string, init: RequestInit = {}) {
  const r = await fetch(URL0 + path, { ...init, headers: { apikey: SRK, Authorization: "Bearer " + SRK, "Content-Type": "application/json", Prefer: "return=representation", ...(init.headers || {}) } });
  const t = await r.text(); if (!r.ok) throw new Error("db " + r.status + " " + t.slice(0, 120)); return t ? JSON.parse(t) : null;
}
const PLAN = { type: "OBJECT", properties: { title: { type: "STRING" }, steps: { type: "ARRAY", items: { type: "STRING" } } }, required: ["steps"] };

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
      const j = await gemini(TEXT_MODELS, [{ inlineData: { mimeType: "image/jpeg", data: b.food } }, { text: "Look at this meal. Name it in a few words (`title`) and list its visible parts in the order a cook would put them on the plate, bottom layer first, 3 to 6 parts, two or three words each (`steps`). Only food you can see. Return JSON." }],
        { temperature: 0.2, maxOutputTokens: 800, responseMimeType: "application/json", responseSchema: PLAN });
      const p = JSON.parse(j?.candidates?.[0]?.content?.parts?.map((x: { text?: string }) => x.text || "").join("") || "{}");
      return out(req, 200, { ok: true, title: clip(p.title, 80), steps: (Array.isArray(p.steps) ? p.steps : []).map((x: unknown) => clip(x, 40)).filter(Boolean).slice(0, 6) });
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
      if (!me.owner) { if (!(await pay(me.uid, 1))) return out(req, 402, { error: "credits" }); paid = 1; }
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
      const j = await gemini(IMAGE_MODELS, refs.map((d: string) => ({ inlineData: { mimeType: "image/jpeg", data: d } })).concat([{ text: text.join("\n") }]),
        { responseModalities: ["IMAGE"], imageConfig: { aspectRatio: "9:16" } });
      const part = (j?.candidates?.[0]?.content?.parts || []).find((p: { inlineData?: { data?: string } }) => p.inlineData && p.inlineData.data);
      if (!part) { await refund(me.uid, paid); paid = 0; return out(req, 502, { error: "no_image", detail: clip(j?.candidates?.[0]?.finishReason || j?.promptFeedback?.blockReason, 60) }); }
      return out(req, 200, { ok: true, image: part.inlineData.data, mime: part.inlineData.mimeType || "image/png" });
    }
    /* 30 Nov 2026 (Emmanuel: "turn that same image into a video then, a B-roll, and ... into a talking video"): an 8 s vertical video from
       a picture: "broll" = the person in the picture moves naturally (what `prompt` says); "talk" = they look into the camera and say `lines` */
    if (b.action === "video") {
      const kind = String(b.kind || ""); if (!/^(broll|talk|food|scene)$/.test(kind) || !b64ok(b.image)) return out(req, 400, { error: "bad_request" });
      /* 27 Dec 2026 (Remix): a scene from its first picture. The words the person says are checked before a credit is taken:
         at most 20 words, and no health claim or rating (the person may have changed what the AI wrote). */
      const scene = kind === "scene" ? RC.inClip(b) : null; if (scene && !scene.ok) return out(req, 400, { error: scene.error });
      const key = Deno.env.get("GEMINI_API_KEY") || ""; if (!key) return out(req, 503, { error: "not_configured" });
      if (!me.owner) { if (!(await pay(me.uid, VIDEO_PRICE))) return out(req, 402, { error: "credits" }); paid = VIDEO_PRICE; }
      await count(me.owner ? "owner" : me.uid, "video_" + kind);
      const lines = clip(b.lines, 400), what = clip(b.prompt, 300);
      const prompt = scene ? RC.clipPrompt(scene.ok) : kind === "talk" ? "A realistic vertical phone selfie video. The person in the picture looks into the camera and says, in a natural, relaxed voice, in the language of the words: \"" + lines + "\". Realistic lip movement and small natural head movements, the same place, clothes and light as the picture. No music, no captions, no text on screen."
        : kind === "food" ? "A realistic vertical food video made from this picture: " + (what || "slow push-in on the plate, steam rising, appetising light") + ". No hands unless asked, no text."
        : "A realistic vertical phone video made from this picture of the same person: " + (what || "they sit relaxed and look around, then into the camera, natural small movements") + ". Handheld phone feel, the same face, clothes and light. No text, no music.";
      let op = "", lastErr = "", lastWhy = "";
      for (const model of await veoModels(key)) {
        const r = await fetch("https://generativelanguage.googleapis.com/v1beta/models/" + encodeURIComponent(model) + ":predictLongRunning", { method: "POST", headers: { "Content-Type": "application/json", "x-goog-api-key": key },
          body: JSON.stringify({ instances: [{ prompt, image: { bytesBase64Encoded: b.image, mimeType: "image/jpeg" } }], parameters: { aspectRatio: "9:16" } }) });
        const t = await r.text();
        if (r.status === 404 || (r.status === 400 && /not found|not supported|unknown model/i.test(t))) { lastErr = "no_model"; continue; }
        const no = r.ok ? "" : off(r.status, t); if (no) { lastErr = no; lastWhy = t; break; }   /* the same answer as for a picture */
        if (!r.ok) { console.error("veo", model, r.status, t.slice(0, 300)); lastErr = "ai_failed"; break; }
        op = (JSON.parse(t) || {}).name || ""; break;
      }
      if (!op) throw refused(lastErr || "ai_failed", lastWhy);
      /* 27 Dec 2026: `rid` is the request's own name, made by the phone before it asks, so a page that was reloaded while this request
         was on its way finds its job again (video_find) instead of paying twice (supabase/tx/ai_jobs_rid_20261227.sql) */
      const rid = /^[a-z0-9]{16,40}$/.test(String(b.rid || "")) ? String(b.rid) : "";
      await sr("/rest/v1/ai_jobs", { method: "POST", body: JSON.stringify(rid ? { op, uid: me.uid, paid, rid } : { op, uid: me.uid, paid }) }); paid = 0;   /* from here the job holds the credits */
      return out(req, 200, { ok: true, op });
    }
    if (b.action === "video_find") {   /* the person's own job by the name their phone gave the request; nothing else is told */
      const rid = String(b.rid || ""); if (!/^[a-z0-9]{16,40}$/.test(rid)) return out(req, 400, { error: "bad_request" });
      const rows = await sr("/rest/v1/ai_jobs?select=op&uid=eq." + encodeURIComponent(me.uid) + "&rid=eq." + rid + "&limit=1");
      return out(req, 200, { ok: true, op: (rows && rows[0] && rows[0].op) || "" });
    }
    if (b.action === "video_status") {
      const op = clip(b.op, 300); if (!/^[A-Za-z0-9/_.-]+$/.test(op)) return out(req, 400, { error: "bad_request" });
      const rows = await sr("/rest/v1/ai_jobs?select=uid,paid,state&op=eq." + encodeURIComponent(op)); const job = rows && rows[0];
      if (!job || job.uid !== me.uid) return out(req, 404, { error: "not_found" });
      const key = Deno.env.get("GEMINI_API_KEY") || "";
      const r = await fetch("https://generativelanguage.googleapis.com/v1beta/" + op, { headers: { "x-goog-api-key": key } }); const j = await r.json();
      if (!j.done) return out(req, 200, { ok: true, done: false });
      const uri = j?.response?.generateVideoResponse?.generatedSamples?.[0]?.video?.uri || "";
      if (j.error || !uri) {
        if (job.state === "running") { await sr("/rest/v1/ai_jobs?op=eq." + encodeURIComponent(op), { method: "PATCH", body: JSON.stringify({ state: "failed" }) }); await refund(job.uid, job.paid); }
        return out(req, 200, { ok: true, done: true, failed: true, why: clip(j?.error?.message || j?.response?.generateVideoResponse?.raiMediaFilteredReasons?.[0], 200) });
      }
      const v = await fetch(uri, { headers: { "x-goog-api-key": key } }); if (!v.ok) return out(req, 502, { error: "download" });
      const bytes = new Uint8Array(await v.arrayBuffer()); let s = ""; for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
      if (job.state === "running") await sr("/rest/v1/ai_jobs?op=eq." + encodeURIComponent(op), { method: "PATCH", body: JSON.stringify({ state: "done" }) });
      return out(req, 200, { ok: true, done: true, video: btoa(s), mime: "video/mp4" });
    }
    if (b.action === "credits") {
      const r = await sr("/rest/v1/ai_credits?select=credits&uid=eq." + me.uid);
      return out(req, 200, { ok: true, owner: me.owner, credits: (r && r[0] && r[0].credits) || 0, picture: 1, video: VIDEO_PRICE });
    }
    return out(req, 400, { error: "bad_action" });
  } catch (e) {
    await refund(me.uid, paid);
    const msg = String((e as Error).message || e), offKey = msg === "not_configured" || msg === "no_quota" || msg === "no_model";
    /* nothing was taken (refund above). The owner also reads what Google said, so the screen can name what to switch on. */
    const detail = me.owner && offKey ? String((e as { detail?: string }).detail || "") : "";
    return out(req, msg === "busy" ? 429 : offKey ? 503 : 502, detail ? { error: msg, detail } : { error: msg });
  }
});
