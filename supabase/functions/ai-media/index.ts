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
// Deploy: functions deploy ai-media (it checks the session itself).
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
const b64ok = (s: unknown) => typeof s === "string" && s.length > 100 && s.length < 2_800_000 && /^[A-Za-z0-9+/=]+$/.test(s.slice(0, 200));

async function gemini(models: string[], parts: unknown[], cfg: Record<string, unknown>) {
  const key = Deno.env.get("GEMINI_API_KEY") || ""; if (!key) throw new Error("not_configured");
  for (const model of models) {
    const r = await fetch("https://generativelanguage.googleapis.com/v1beta/models/" + encodeURIComponent(model) + ":generateContent", {
      method: "POST", headers: { "Content-Type": "application/json", "x-goog-api-key": key }, body: JSON.stringify({ contents: [{ role: "user", parts }], generationConfig: cfg }) });
    if (r.status === 404 || (r.status === 400 && /not found|not supported|unknown model/i.test(await r.clone().text()))) continue;
    if (r.status === 429) throw new Error(/quota|billing/i.test(await r.clone().text()) ? "no_quota" : "busy");   /* no_quota: Google billing is not switched on for images */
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
    if (b.action === "image") {
      const kind = String(b.kind || ""), refs = (Array.isArray(b.refs) ? b.refs : []).filter(b64ok).slice(0, 3);
      if (!/^(me|food|bite)$/.test(kind) || !refs.length) return out(req, 400, { error: "bad_request" });
      if (!me.owner) { if (!(await pay(me.uid, 1))) return out(req, 402, { error: "credits" }); paid = 1; }
      await count(me.owner ? "owner" : me.uid, "image_" + kind);
      const steps = (Array.isArray(b.steps) ? b.steps : []).map((x: unknown) => clip(x, 40)).filter(Boolean).slice(0, 6), step = Math.max(1, Math.min(steps.length || 1, Number(b.step) || 1));
      const title = clip(b.title, 80) || "the meal";
      const text = kind === "me" ? [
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
      const kind = String(b.kind || ""); if (!/^(broll|talk|food)$/.test(kind) || !b64ok(b.image)) return out(req, 400, { error: "bad_request" });
      const key = Deno.env.get("GEMINI_API_KEY") || ""; if (!key) return out(req, 503, { error: "not_configured" });
      if (!me.owner) { if (!(await pay(me.uid, VIDEO_PRICE))) return out(req, 402, { error: "credits" }); paid = VIDEO_PRICE; }
      await count(me.owner ? "owner" : me.uid, "video_" + kind);
      const lines = clip(b.lines, 400), what = clip(b.prompt, 300);
      const prompt = kind === "talk" ? "A realistic vertical phone selfie video. The person in the picture looks into the camera and says, in a natural, relaxed voice, in the language of the words: \"" + lines + "\". Realistic lip movement and small natural head movements, the same place, clothes and light as the picture. No music, no captions, no text on screen."
        : kind === "food" ? "A realistic vertical food video made from this picture: " + (what || "slow push-in on the plate, steam rising, appetising light") + ". No hands unless asked, no text."
        : "A realistic vertical phone video made from this picture of the same person: " + (what || "they sit relaxed and look around, then into the camera, natural small movements") + ". Handheld phone feel, the same face, clothes and light. No text, no music.";
      let op = "", lastErr = "";
      for (const model of await veoModels(key)) {
        const r = await fetch("https://generativelanguage.googleapis.com/v1beta/models/" + encodeURIComponent(model) + ":predictLongRunning", { method: "POST", headers: { "Content-Type": "application/json", "x-goog-api-key": key },
          body: JSON.stringify({ instances: [{ prompt, image: { bytesBase64Encoded: b.image, mimeType: "image/jpeg" } }], parameters: { aspectRatio: "9:16" } }) });
        const t = await r.text();
        if (r.status === 404 || (r.status === 400 && /not found|not supported|unknown model/i.test(t))) { lastErr = "no_model"; continue; }
        if (r.status === 429) { lastErr = /quota|billing/i.test(t) ? "no_quota" : "busy"; break; }
        if (!r.ok) { console.error("veo", model, r.status, t.slice(0, 300)); lastErr = "ai_failed"; break; }
        op = (JSON.parse(t) || {}).name || ""; break;
      }
      if (!op) throw new Error(lastErr || "ai_failed");
      await sr("/rest/v1/ai_jobs", { method: "POST", body: JSON.stringify({ op, uid: me.uid, paid }) }); paid = 0;   /* from here the job holds the credits */
      return out(req, 200, { ok: true, op });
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
    const msg = String((e as Error).message || e);
    return out(req, msg === "busy" ? 429 : msg === "not_configured" || msg === "no_quota" ? 503 : 502, { error: msg });
  }
});
