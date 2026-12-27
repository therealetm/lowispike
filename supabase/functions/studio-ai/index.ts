// studio-ai: the small AI helper behind LOWiSPIKE Studio (22 Nov 2026, Emmanuel: "my workflow is going to be simple. I copy the link of
// their TikTok video and the rest should be done ... it transcribes the video, it can translate the video, and based on the transcript it
// can fill up the strategy section").
// Uses the project's existing GEMINI_API_KEY secret (the same key food-photo uses); the browser never sees it.
//
//   POST {action:"fill", link, transcript?, lang}  owner only (public.is_app_owner()):
//        reads the TikTok link (creator, caption, cover, via the tiktok-meta function), tries to fetch the video and have Gemini
//        transcribe it when no transcript is given, then writes a short strategy. Returns {ok, meta, transcript, transcribed, hook, strategy, why}.
//        If TikTok refuses the video download, transcribed=false and the owner pastes the transcript (then the strategy is written from it).
//   POST {action:"profile", link}  anyone (30 a day per connection): a TikTok / Instagram profile -> {name, handle, bio, avatar, followers}
//   POST {action:"translate", text, to}  anyone on the app's origin: translates text (max 6000 chars) into en / de / es, or (since
//        19 Dec 2026) into any language of langs.ts (the same list as studio/langs.js): `to` is a code ("ja") or a full name of the
//        list ("Japanese", "Italian", "Türkçe"); anything else answers 400 bad_lang. Returns {text, lang (the code)}.
//   POST {action:"captions", bio, examples:[{hook,text}], clips:[{sec, style}], lang}  every signed-in person, 20 a day (owner: no cap) (24 Nov 2026, Emmanuel: "upload that
//        60-second video and it will automatically be cut ... every chopped up version has a text on screen that's been generated
//        automatically ... based on the text on screen details that I want ... one is in I form, one is in U form ... one is teaching"):
//        one text-on-screen line per clip, in the creator's own voice (bio), learning the style from the playlist examples, sized so it
//        can be read in the clip's seconds. Returns {texts:[...]} in the same order.
//   POST {action:"spoken", bio, examples, n, avoid, lang} / {action:"transcribe", audio (wav base64, one part of at most ~70 s; 40 parts a day)} / {action:"edit", segs:[{t,d}],
//        target, hook, bio, examples}  every signed-in person (30 Nov 2026, the Spoken videos): texts on screen for talking videos in the
//        shape of the viral examples; a recording's phrases with times; the phrases to keep for a ~61 s cut (never new words).
//   POST {action:"words", link}  every signed-in person, 10 a day (owner: no cap) (23 Nov 2026, Emmanuel: "I send a link of a video that I'm about to copy, and it then gives
//        me the transcript, if there is a transcript, or the text on the screen ... and the bio. And then I can translate it"):
//        a TikTok video -> {caption, author, transcript (spoken words), onscreen (text shown on screen), transcribed}. When the video
//        file cannot be fetched (Instagram, or TikTok refuses), only the caption comes back and transcribed=false.
//        16 Dec 2026: also {views (the play count, 0 when unknown), handle}.
//   POST {action:"remix", text, samples:[up to 5 of the person's own captions]}  every signed-in member, counted like "words" (16 Dec 2026):
//        the text in the person's own voice, same meaning, length and language -> {text}. An empty text -> 400 bad_request (nothing counted).
//   POST {action:"style", text, examples:[up to 25 real texts by ONE creator from the person's Swipe file], notes?, who?, to?, near?:[up to 10 texts of the same playlist]}  every signed-in member,
//        30 a day (owner: no cap) (16 Dec 2026, Emmanuel: "There's one creator in the swipe file. I want to be able to select him so that now
//        when I paste in my text, doesn't matter what it is, it will convert it into something he would write"): the text rewritten as that
//        creator would put it on screen -> {options:[3 strings], voice (how the creator writes, 5 lines)}. An empty text -> 400 bad_request (nothing counted, the phone asks that
//        way whether this action exists); no examples -> 400 no_examples (nothing counted).
//   POST {action:"write", v:1, stream, run, kind, lang, ui, targets|n, account, liked, avoid, ask?, paste?, pool}  every signed-in member (counts once as
//        captions / spoken) (10 Dec 2026, owner message 13: "analyze that and then creatively recreate new text based on the viral structure
//        ... something that checks for logic ... I should be able to see what it's doing in the back end"): the text engine (engine.ts pure,
//        run.ts I/O): a plan in code, the Writer on one viral donor's structure per part, code checks, a separate Editor, one repair round,
//        the pick; streamed as server-sent events and stored per run (public.studio_runs). {action:"run", id} / {action:"stop", id}: a run's
//        stored events / stop it. {action:"study", pool, compute?}: cached blueprints (owner: study the rest). DATA_CONTRACTS.md "studio-ai write".
// Deploy: supabase functions deploy studio-ai --no-verify-jwt  (it checks the session itself for fill)
import { buildPrompt, finish, langName, parseTexts, stripRules, type WriteIn } from "./write.ts";
import { engPlan, engPick, engMax, engKey, engParseWish, engPass, engScore, engChecks, engObjects, engPrompts } from "./engine.ts";
import { runWrite, runStudy, runGet, runStop, runSelftest2 } from "./run.ts";
import { FIXTURE, legacyRemixPrompt, OLD_MODELS } from "./legacy.ts";
/* 19 Dec 2026: the languages a text can be put into (the allowlist behind "translate") */
import { pickLang } from "./langs.ts";
const ORIGINS = [/^https:\/\/therealetm\.github\.io$/, /^https:\/\/(www\.)?lowispike\.com$/, /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/, /^capacitor:\/\/localhost$/];
const MODELS = (Deno.env.get("GEMINI_MODEL") || "gemini-3.5-flash-lite,gemini-3.1-flash-lite,gemini-2.5-flash-lite").split(",").map((s) => s.trim()).filter(Boolean);
/* 9 Dec 2026: the texts on screen are written by the strongest model the key has (a flash model, thinking), falling back to the light ones;
   a busy model (429) hands over to the next one instead of failing the whole request */
const WRITE_MODELS = Array.from(new Set((Deno.env.get("GEMINI_WRITE_MODEL") || "gemini-3.5-flash,gemini-3-flash,gemini-2.5-flash").split(",").map((s) => s.trim()).filter(Boolean).concat(MODELS)));
const UA = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Safari/605.1.15";
const MAX_VIDEO = 18 * 1024 * 1024;
const LANG: Record<string, string> = { en: "English", de: "German", es: "Spanish" };

function cors(req: Request): Record<string, string> {
  const o = req.headers.get("origin") || "";
  return { "Access-Control-Allow-Origin": ORIGINS.some((r) => r.test(o)) ? o : "https://therealetm.github.io", "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type", "Access-Control-Allow-Methods": "POST, OPTIONS", Vary: "Origin" };
}
const out = (req: Request, status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { ...cors(req), "Content-Type": "application/json" } });
const clip = (s: unknown, n: number) => String(s == null ? "" : s).replace(/\u0000/g, "").trim().slice(0, n);

async function isOwner(req: Request): Promise<boolean> {
  const auth = req.headers.get("authorization") || "", url = Deno.env.get("SUPABASE_URL"), anon = Deno.env.get("SUPABASE_ANON_KEY");
  if (!/^Bearer\s+\S+/.test(auth) || !url || !anon) return false;
  try { const r = await fetch(url + "/rest/v1/rpc/is_app_owner", { method: "POST", headers: { apikey: anon, Authorization: auth, "Content-Type": "application/json" }, body: "{}" }); return r.ok && (await r.json()) === true; } catch (_e) { return false; }
}
/* the signed-in person's id (their session token), "" when not signed in */
async function userId(req: Request): Promise<string> {
  const auth = req.headers.get("authorization") || "", url = Deno.env.get("SUPABASE_URL"), anon = Deno.env.get("SUPABASE_ANON_KEY");
  if (!/^Bearer\s+\S+/.test(auth) || !url || !anon) return "";
  try { const r = await fetch(url + "/auth/v1/user", { headers: { apikey: anon, Authorization: auth } }); if (!r.ok) return ""; const u = await r.json(); return typeof u?.id === "string" ? u.id : ""; } catch (_e) { return ""; }
}
/* 25 Nov 2026 (Emmanuel: "Why would I be owner only? I'm doing this so people can also use this exact thing like me"): the video machine's
   texts (captions) and a video's words from a link (words) are for every signed-in person, each with their own daily limit; the owner
   keeps his bigger one. Adding to the shared Swipe file (fill) stays the owner's. Returns the limit subject, or "" (then: sign_in). */
/* 8 Dec 2026: the Studio's AI is for members, and for everyone with an account while the owner has the payment lock off
   (supabase/tx/studio_lock_20261208.sql). This function asks the database itself: studio_member_uid() reads the account fresh,
   so someone who paid a minute ago is in. Until today the rule sat inside ai_take, where it also stopped the app's own AI
   (lowi-ai) for everyone who is not a Studio member. Signed in but not a member: { sub: "", why: "members_only" }. */
async function isMember(uid: string, req: Request): Promise<boolean> {
  const url = Deno.env.get("SUPABASE_URL"), key = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY"), anon = Deno.env.get("SUPABASE_ANON_KEY");
  try { const r = await fetch(url + "/rest/v1/rpc/studio_member_uid", { method: "POST", headers: { apikey: key!, Authorization: "Bearer " + key, "Content-Type": "application/json" }, body: JSON.stringify({ p: uid }) }); if (r.ok) return (await r.json()) === true; } catch (_e) { /* ask the session instead */ }
  try { const r = await fetch(url + "/rest/v1/rpc/is_studio_member", { method: "POST", headers: { apikey: anon!, Authorization: req.headers.get("authorization") || "", "Content-Type": "application/json" }, body: "{}" }); return r.ok && (await r.json()) === true; } catch (_e) { return false; }
}
async function who(req: Request, feature: string): Promise<{ sub: string; max: number; why?: string }> {
  const PER = { captions: [0, 20], words: [0, 30], spoken: [0, 20], transcribe: [0, 40], edit: [0, 20] } as Record<string, number[]>;   /* [owner (no cap, see take), everyone else] */
  if (await isOwner(req)) return { sub: "owner", max: PER[feature][0] };
  const uid = await userId(req); if (!uid) return { sub: "", max: 0 };
  return (await isMember(uid, req)) ? { sub: uid, max: PER[feature][1] } : { sub: "", max: 0, why: "members_only" };
}
/* 22 Nov 2026: Studio shares the app's AI limits (public.ai_usage): translate 20 a day per person, fill 100 a day for the owner */
/* the owner (subject "owner") is counted but never stopped (25 Nov 2026, Emmanuel: "you are capping me, the admin. Don't do that") */
async function take(subject: string, feature: string, max: number): Promise<string> {
  const free = subject === "owner", NO_CAP = 1_000_000_000;
  const url = Deno.env.get("SUPABASE_URL"), key = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  try { const r = await fetch(url + "/rest/v1/rpc/ai_take", { method: "POST", headers: { apikey: key!, Authorization: "Bearer " + key, "Content-Type": "application/json" }, body: JSON.stringify({ p_subject: subject, p_feature: feature, p_user_max: free ? NO_CAP : max, p_global_max: free ? NO_CAP : 400 }) }); return r.ok ? String(await r.json()) : "error"; } catch (_e) { return "error"; }
}
async function gemini(parts: unknown[], schema: unknown, maxTokens = 2048, plain = false) {
  const key = Deno.env.get("GEMINI_API_KEY") || ""; if (!key) throw new Error("not_configured");
  for (const model of MODELS) {
    const r = await fetch("https://generativelanguage.googleapis.com/v1beta/models/" + encodeURIComponent(model) + ":generateContent", {
      method: "POST", headers: { "Content-Type": "application/json", "x-goog-api-key": key },
      body: JSON.stringify({ contents: [{ role: "user", parts }], generationConfig: plain ? { temperature: 0.7, maxOutputTokens: maxTokens } : { temperature: 0.2, maxOutputTokens: maxTokens, responseMimeType: "application/json", responseSchema: schema } }),
    });
    if (r.status === 404 || r.status === 400 && /not found|not supported|unknown model/i.test(await r.clone().text())) continue;
    if (r.status === 429) throw new Error("busy");
    if (!r.ok) throw new Error("ai_failed " + r.status);
    const j = await r.json(), text = j?.candidates?.[0]?.content?.parts?.map((p: { text?: string }) => p.text || "").join("") || "";
    if (plain) return text;
    return JSON.parse(text);
  }
  throw new Error("no_model");
}
const tmo = (ms: number) => (typeof AbortSignal !== "undefined" && AbortSignal.timeout ? AbortSignal.timeout(ms) : undefined);
/* 9 Dec 2026: one call for texts on screen: the write models in order; JSON {texts}; a busy, missing or failing model hands over */
async function geminiWrite(prompt: string, models = WRITE_MODELS, temperature = 0.9, schema: unknown = CAPS): Promise<{ raw: unknown; model: string }> {
  const key = Deno.env.get("GEMINI_API_KEY") || ""; if (!key) throw new Error("not_configured");
  let busy = false, last = "";
  for (const model of models) {
    let r: Response;
    try {
      r = await fetch("https://generativelanguage.googleapis.com/v1beta/models/" + encodeURIComponent(model) + ":generateContent", {
        signal: tmo(70_000), method: "POST", headers: { "Content-Type": "application/json", "x-goog-api-key": key },
        body: JSON.stringify({ contents: [{ role: "user", parts: [{ text: prompt }] }], generationConfig: { temperature, topP: 0.95, maxOutputTokens: 8192, responseMimeType: "application/json", responseSchema: schema } }),
      });
    } catch (e) { last = "timeout"; console.error("write", model, String(e).slice(0, 120)); continue; }
    if (r.status === 429) { busy = true; continue; }
    if (!r.ok) { last = "ai_failed " + r.status; if (r.status !== 404) console.error("write", model, r.status, (await r.text()).slice(0, 160)); continue; }
    const j = await r.json(), c = j?.candidates?.[0];
    const text = (c?.content?.parts || []).filter((p: { thought?: boolean }) => !p.thought).map((p: { text?: string }) => p.text || "").join("");
    if (!text.trim()) { last = "empty " + (c?.finishReason || ""); continue; }
    return { raw: text, model };
  }
  throw new Error(busy ? "busy" : last || "no_model");
}
/* a few passages from the creator's Knowledge that match today's topic (the same index the Knowledge chat uses); [] when none */
async function knowledgeFor(q: string): Promise<string[]> {
  const url = Deno.env.get("SUPABASE_URL"), key = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  const tsq = Array.from(new Set(String(q || "").toLowerCase().split(/[^\p{L}\p{N}]+/u).filter((w) => w.length > 3))).slice(0, 12).join(" | ");
  if (!tsq || !url || !key) return [];
  const h = { apikey: key, Authorization: "Bearer " + key, "Content-Type": "application/json" };
  try {
    const get = async (p: string) => { const r = await fetch(url + "/rest/v1/" + p, { headers: h, signal: tmo(8000) }); return r.ok ? await r.json() : []; };
    const [hid, jobs, docs] = await Promise.all([get("knowledge_hidden?select=job"), get("tx_jobs?done=gt.0&select=id&limit=200"), get("knowledge_docs?status=eq.ready&select=id&limit=300")]);
    const off = new Set((hid || []).map((x: { job: string }) => x.job));
    const allowed = (jobs || []).filter((j: { id: string }) => !off.has(j.id)).map((j: { id: string }) => "tx:" + j.id).concat((docs || []).map((d: { id: string }) => "pdf:" + d.id));
    if (!allowed.length) return [];
    const r = await fetch(url + "/rest/v1/rpc/knowledge_search", { method: "POST", headers: h, signal: tmo(8000), body: JSON.stringify({ tsq, qemb: null, lim: 4, allowed }) });
    if (!r.ok) return [];
    return ((await r.json()) || []).map((x: { text: string }) => clip(x.text, 700)).filter(Boolean);
  } catch (_e) { return []; }
}
/* 10 Dec 2026: the engine's Knowledge search: the query is built by engine.ts (an AND of up to 3 content words, then an OR); [] when none */
async function knowledgeSearch(tsq: string, lim = 4): Promise<string[]> {
  const url = Deno.env.get("SUPABASE_URL"), key = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!/^[\p{L}\p{N}]+( [&|] [\p{L}\p{N}]+)*$/u.test(String(tsq || "")) || !url || !key) return [];
  const h = { apikey: key, Authorization: "Bearer " + key, "Content-Type": "application/json" };
  try {
    const get = async (p: string) => { const r = await fetch(url + "/rest/v1/" + p, { headers: h, signal: tmo(8000) }); return r.ok ? await r.json() : []; };
    const [hid, jobs, docs] = await Promise.all([get("knowledge_hidden?select=job"), get("tx_jobs?done=gt.0&select=id&limit=200"), get("knowledge_docs?status=eq.ready&select=id&limit=300")]);
    const off = new Set((hid || []).map((x: { job: string }) => x.job));
    const allowed = (jobs || []).filter((j: { id: string }) => !off.has(j.id)).map((j: { id: string }) => "tx:" + j.id).concat((docs || []).map((d: { id: string }) => "pdf:" + d.id));
    if (!allowed.length) return [];
    const r = await fetch(url + "/rest/v1/rpc/knowledge_search", { method: "POST", headers: h, signal: tmo(8000), body: JSON.stringify({ tsq, qemb: null, lim: Math.max(1, Math.min(8, lim)), allowed }) });
    if (!r.ok) return [];
    return ((await r.json()) || []).map((x: { text: string }) => clip(x.text, 700)).filter(Boolean);
  } catch (_e) { return []; }
}
/* the whole writing step: one prompt, the answer cleaned and checked, one more call for the ones that were not good enough */
async function writeTexts(x: WriteIn): Promise<{ texts: string[]; model: string; dropped: number }> {
  const want = x.n;
  const a = await geminiWrite(buildPrompt(x));
  const f = finish(parseTexts(a.raw), x);
  let good = f.good.slice(0, want), model = a.model, dropped = f.bad.length;
  if (good.length < want) {
    const y: WriteIn = { ...x, n: want - good.length, lens: (x.lens || []).slice(good.length), avoid: (x.avoid || []).concat(good, f.bad.map((b) => b.t)) };
    try { const b = await geminiWrite(buildPrompt(y)), g = finish(parseTexts(b.raw), y, good); good = good.concat(g.good).slice(0, want); dropped += g.bad.length; model = b.model; }
    catch (e) { console.error("write again", String(e).slice(0, 120)); }
  }
  /* last resort: a text that is only a bit short or long is better than an empty card; dashes and fragments never come back */
  if (good.length < want) for (const b of f.bad) if (good.length < want && b.why.every((w) => w === "short" || w === "long") && !good.includes(b.t)) good.push(b.t);
  if (f.bad.length) console.log("write dropped", JSON.stringify(f.bad.map((b) => b.why)));
  return { texts: good, model, dropped };
}
/* what the phone sends, as the writer's input: new apps send the parts (brief, say, paste, pocket ...), older ones one long bio */
function writeIn(body: Record<string, unknown>, n: number, lang: string, kind: "broll" | "spoken", lens: number[]): WriteIn {
  const arr = (v: unknown, k: number, len: number) => (Array.isArray(v) ? v : []).slice(0, k).map((s) => clip(s, len)).filter(Boolean);
  const say = clip(body.say, 500), paste = clip(body.paste, 1200);
  return {
    brief: clip(body.brief != null ? body.brief : stripRules(String(body.bio || "")), 6000), pocket: clip(body.pocket, 200), onePov: body.onePov === true,
    say, paste, examples: (Array.isArray(body.examples) ? body.examples : []).slice(0, 30) as WriteIn["examples"],
    taste: arr(body.taste, 12, 300), avoid: arr(body.avoid, 40, 300), lens, n, lang: langName(lang), kind,
    emoji: /\bemoji|\bemojis?\b/i.test(say),
  };
}
/* the video file behind a TikTok link: its page carries the play address and the cookies TikTok wants back. Best effort. */
/* 10 Dec 2026: `info.views` = the page's play count (itemStruct.stats.playCount), 0 when the page does not give it */
async function tiktokVideo(link: string, info?: { views: number }): Promise<{ b64: string; mime: string } | null> {
  try {
    let r = await fetch(link, { headers: { "User-Agent": UA, "Accept-Language": "en" }, redirect: "follow" });
    if (!r.ok) return null;
    const cookies = (r.headers.get("set-cookie") || "").split(/,(?=\s*[A-Za-z0-9_-]+=)/).map((c) => c.split(";")[0].trim()).filter(Boolean).join("; ");
    const h = await r.text(), m = /<script id="__UNIVERSAL_DATA_FOR_REHYDRATION__"[^>]*>([\s\S]*?)<\/script>/.exec(h);
    const it = m ? JSON.parse(m[1])?.__DEFAULT_SCOPE__?.["webapp.video-detail"]?.itemInfo?.itemStruct : null;
    if (info) info.views = Math.max(0, Math.floor(Number(it?.stats?.playCount) || Number(it?.statsV2?.playCount) || 0));
    const src = it?.video?.playAddr || it?.video?.downloadAddr || "";
    if (!/^https:\/\//.test(src)) return null;
    r = await fetch(src, { headers: { "User-Agent": UA, Referer: "https://www.tiktok.com/", Cookie: cookies, Range: "bytes=0-" } });
    if (!r.ok && r.status !== 206) return null;
    const b = new Uint8Array(await r.arrayBuffer()); if (!b.length || b.length > MAX_VIDEO) return null;
    let s = ""; for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode(...b.subarray(i, i + 0x8000));
    return { b64: btoa(s), mime: "video/mp4" };
  } catch (_e) { return null; }
}
async function meta(link: string) {
  const url = Deno.env.get("SUPABASE_URL"), anon = Deno.env.get("SUPABASE_ANON_KEY");
  try { const r = await fetch(url + "/functions/v1/tiktok-meta", { method: "POST", headers: { apikey: anon!, Authorization: "Bearer " + anon, "Content-Type": "application/json" }, body: JSON.stringify({ url: link }) }); const j = await r.json(); return j && j.ok && j.meta ? j.meta : {}; } catch (_e) { return {}; }
}
/* 22 Nov 2026 (Emmanuel: "they can even just paste in their profile link ... then that takes the bio and their profile picture"):
   a public TikTok or Instagram profile page -> name, @handle, bio, numbers and the picture (as a small data URL, because TikTok's own
   picture links expire). Best effort: when the page gives nothing, ok:false and the person types the name themselves. */
async function asDataUrl(src: string): Promise<string> {
  try { const r = await fetch(src, { headers: { "User-Agent": UA, Referer: "https://www.tiktok.com/" } }); if (!r.ok) return "";
    const b = new Uint8Array(await r.arrayBuffer()); if (!b.length || b.length > 200_000) return "";
    let s = ""; for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode(...b.subarray(i, i + 0x8000));
    return "data:" + (r.headers.get("content-type") || "image/jpeg").split(";")[0] + ";base64," + btoa(s); } catch (_e) { return ""; }
}
const og = (h: string, k: string) => { const m = new RegExp('<meta[^>]+(?:property|name)="' + k + '"[^>]+content="([^"]*)"', "i").exec(h) || new RegExp('<meta[^>]+content="([^"]*)"[^>]+(?:property|name)="' + k + '"', "i").exec(h); return m ? m[1].replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#39;/g, "'") : ""; };
async function profile(link: string) {
  const tt = /tiktok\.com\/@([A-Za-z0-9._]+)/i.exec(link), ig = /instagram\.com\/([A-Za-z0-9._]+)/i.exec(link);
  const url = tt ? "https://www.tiktok.com/@" + tt[1] : ig ? "https://www.instagram.com/" + ig[1] + "/" : "";
  if (!url) return null;
  const r = await fetch(url, { headers: { "User-Agent": UA, "Accept-Language": "en" }, redirect: "follow" }); if (!r.ok) return { handle: "@" + (tt || ig)![1] };
  const h = await r.text();
  if (tt) {
    const m = /<script id="__UNIVERSAL_DATA_FOR_REHYDRATION__"[^>]*>([\s\S]*?)<\/script>/.exec(h);
    try { const ui = m ? JSON.parse(m[1])?.__DEFAULT_SCOPE__?.["webapp.user-detail"]?.userInfo : null, u = ui?.user || {}, st = ui?.stats || {};
      if (u.uniqueId) return { name: clip(u.nickname, 80), handle: "@" + clip(u.uniqueId, 60), bio: clip(u.signature, 300), avatar: await asDataUrl(u.avatarMedium || u.avatarThumb || ""), followers: Number(st.followerCount) || 0, likes: Number(st.heartCount) || 0, videos: Number(st.videoCount) || 0 }; } catch (_e) { /* fall through */ }
  }
  const title = og(h, "og:title"), desc = og(h, "og:description"), img = og(h, "og:image");
  return { name: clip(title.replace(/\s*[(|•].*$/, ""), 80), handle: "@" + (tt || ig)![1], bio: clip(desc, 300), avatar: img ? await asDataUrl(img) : "" };
}
const FILL = { type: "OBJECT", properties: { transcript: { type: "STRING" }, hook: { type: "STRING" }, strategy: { type: "ARRAY", items: { type: "STRING" } }, why: { type: "STRING" } }, required: ["hook", "strategy", "why"] };
const TRANS = { type: "OBJECT", properties: { text: { type: "STRING" } }, required: ["text"] };
const CAPS = { type: "OBJECT", properties: { texts: { type: "ARRAY", items: { type: "STRING" } } }, required: ["texts"] };
const SEGS = { type: "OBJECT", properties: { segs: { type: "ARRAY", items: { type: "OBJECT", properties: { s: { type: "NUMBER" }, e: { type: "NUMBER" }, t: { type: "STRING" }, f: { type: "BOOLEAN" } }, required: ["s", "e", "t"] } } }, required: ["segs"] };
const KEEP = { type: "OBJECT", properties: { keep: { type: "ARRAY", items: { type: "INTEGER" } }, why: { type: "STRING" } }, required: ["keep"] };
const YT_SECS = 900;   /* how much of one YouTube video a member's "words" hears */
const WORDS = { type: "OBJECT", properties: { transcript: { type: "STRING" }, onscreen: { type: "STRING" } }, required: ["transcript", "onscreen"] };
/* 27 Dec 2026 (Remix, second pass): with `watch` the same look at the video also notes when each line starts, where the picture cuts,
   how lively it is and how its first picture is set up, in words and without a word about who is in it. Nothing else is fetched.
   27 Dec 2026 (evening, "the way he talks, the way his gestures"): and `moves`, what the body, the hands and the head do over the
   video, in order. The video model cannot copy another video's motion, so the motion goes on in words (remix-core seenOf). */
const WORDS_SEEN = { type: "OBJECT", properties: { transcript: { type: "STRING" }, onscreen: { type: "STRING" }, sec: { type: "NUMBER" },
  timed: { type: "ARRAY", items: { type: "OBJECT", properties: { t: { type: "NUMBER" }, text: { type: "STRING" } }, required: ["t", "text"] } },
  cuts: { type: "ARRAY", items: { type: "NUMBER" } }, energy: { type: "STRING", enum: ["calm", "even", "lively", "high"] }, frame: { type: "STRING" },
  moves: { type: "ARRAY", items: { type: "OBJECT", properties: { t: { type: "NUMBER" }, what: { type: "STRING" } }, required: ["t", "what"] } } }, required: ["transcript", "onscreen", "sec", "timed", "cuts", "energy", "frame", "moves"] };
const SEEN_ASK = [
  "`sec`: how long the video is, in seconds.",
  "`timed`: the spoken sentences again, one entry per sentence, with `t`: the second that sentence starts.",
  "`cuts`: the seconds at which the picture cuts to another shot (empty if it is one take).",
  "`energy`: how lively the speaker and the picture are: calm, even, lively or high.",
  "`frame`: how the very first picture is set up, in English, in at most three short sentences: how close and from where the camera looks, how the body is placed, what the hands do and hold (a box, a jar, a phone: the kind of thing, never a brand), and the kind of place. Nothing about who is in it: no gender, age, looks, hair, skin, clothes or name.",
  "`moves`: what the body, the hands and the head DO over the video, in order: at most 12 entries, each with `t` (the second it starts) and `what` in English in at most 8 words, without a subject and without pronouns (leans toward the lens, points at the lens, raises the thing in one hand, counts on the fingers, shrugs, nods twice). Only movement. Nothing about who is in it: no gender, age, looks, hair, skin, clothes or name.",
];
const STYLE = { type: "OBJECT", properties: { voice: { type: "STRING" }, options: { type: "ARRAY", items: { type: "STRING" } } }, required: ["voice", "options"], propertyOrdering: ["voice", "options"] };
/* 16 Dec 2026 ("Write like", studio/creator-style.js): the whole prompt of the `style` action. No guessing: the model gets the creator's
   real texts. `lang` is a language name, or "" = the language of the text.
   Reworked the same day (Emmanuel, after the first live try: "some of the text didn't even make sense or was Davi style"): the answers
   were third-person paraphrases of his sentence, while the creator writes first-person one-liners with a turn. So the model now
   (1) writes down how the creator writes first, in `voice` (five lines; the schema puts it before `options`), (2) recasts the IDEA into
   that format (the point of view may change), (3) makes every option readable by someone who never saw the IDEA, (4) stays inside the
   word range counted here in code from the examples. `near` = texts of other creators from the same playlist: a weaker signal.
   A pure function with no outside state: tests/style-2-20261216.test.cjs runs it. */
function stylePrompt(text: string, examples: string[], notes: string, who: string, lang: string, near: string[] = []): string {
  const count = (e: string) => e.split(/\s+/).filter(Boolean).length;
  const wc = examples.map(count), lo = Math.min(...wc), hi = Math.max(...wc), n = examples.length;
  const min = Math.max(3, Math.floor(lo * (n < 3 ? 0.7 : 0.85))), max = Math.max(min + 2, Math.ceil(hi * (n < 3 ? 1.25 : 1.1)));
  const lines = examples.map((e) => e.split("\n").filter((l) => l.trim()).length), lmax = Math.max(...lines);
  return [
    "You turn one IDEA into the text on screen of a short video, written the way one specific creator" + (who ? " (" + who + ")" : "") + " writes theirs.",
    "This is a recast, not a paraphrase. An option that only says the IDEA again in other words has failed, even when it is well written.",
    n === 1
      ? "Below is the 1 real text by this creator that is known. It is your only source for the voice, so treat it as the format itself: its point of view, its number of sentences and its turn ARE the pattern. Do not blend it with a general social media voice."
      : "Below are " + n + " real texts by this ONE creator (text on screen and opening lines of their videos, most viewed first). They are your only source for the voice." + (n < 3 ? " There are only " + n + ", so stay close to what they do. Do not blend them with a general social media voice." : ""),
    "STEP 1. Fill `voice` first, before any option: exactly 5 short lines about the CREATOR'S TEXTS (nothing about the IDEA yet), each starting with its label:",
    "POV: who speaks (I, you, we, nobody) and who is spoken to",
    "ABOUT: whose life it is about (the writer's own habits and flaws, the viewer, people in general) and the attitude (self-mocking, proud, dry, warm)",
    "TURN: how one text is built and where the joke or twist lands, written as a pattern with placeholders in square brackets, in the creator's own sentence shapes (for example \"[setup]. [second sentence that undercuts it]\")",
    "SIZE: how many sentences and lines one text has, and how many words",
    "SURFACE: capital letters, punctuation, emoji, slang, numerals",
    "STEP 2. Write 3 `options`: the IDEA recast into the pattern you wrote down in `voice`.",
    "Rules:",
    "1. Point of view comes from the creator, not from the IDEA. If the creator writes as \"I\" about their own life and the IDEA is a general claim about \"people\" or \"humans\", turn the claim into a first-person confession, or into a \"you\" call-out if that is how the creator writes. Keep the IDEA's point; change who is saying it.",
    "2. Use the creator's TURN: the same number of sentences, the setup and the twist in the same places. You may reorder the IDEA and drop filler words to make it fit.",
    "3. Keep the core of the IDEA: someone who knows the IDEA must recognise the same observation in every option. Speaking as \"I\" or to \"you\" is voice, not a new fact. Add no stories, numbers, names, studies, places or examples that are not in the IDEA. The IDEA may be a topic, a question or a rough sentence: turn it into the on-screen text itself, do not answer it and do not explain it.",
    "4. Every option must make sense on its own. The viewer never sees the IDEA: they read only your option, once, on a video. So each option says the whole thought (who does what, and what comes of it) in plain words. No \"them\", \"it\", \"that\" or \"this\" unless the option itself says who or what is meant. No half sentence that needs the one before it. Read each option cold before you return it; if it would puzzle a stranger, rewrite it.",
    "5. Length: the creator's texts have " + (lo === hi ? lo : lo + " to " + hi) + " words. Each option has " + min + " to " + max + " words" + (lmax > 1 ? ", on at most " + lmax + " lines" : ", written as one block without line breaks") + ". Count before you return.",
    "6. Surface as in the examples: the same use of capital letters and full stops, the same emoji habits (never add an emoji when the examples have none). No hashtags, no quotation marks around the text, no dashes as separators.",
    "7. Borrow the skeleton, never the content: never more than four words in a row from any example, and none of an example's subjects (what an example is about, its people, places and things, stays in the example unless the IDEA is about the same).",
    "8. Write in " + (lang || "the language of the IDEA") + ", also when the examples are in another language. Carry the voice over, not the words.",
    "9. The 3 options differ in how they are built, not only in their words: the first is the closest fit to the creator's TURN; the second takes the IDEA from the other side (for example the other person in it); the third is the shortest version that still passes rule 4.",
    'Return JSON {"voice": "five lines", "options": ["...", "...", "..."]} and nothing else.',
    "EXAMPLES (real texts by the creator):\n" + examples.map((e, i) => (i + 1) + ". " + e.replace(/\n/g, " / ")).join("\n"),
    examples.some((e) => e.includes("\n")) ? 'In the examples " / " marks a line break. Break your lines the same way and write real line breaks, not " / ".' : "",
    near.length ? "SAME GENRE, OTHER CREATORS (texts from the playlist this creator is saved in). A weaker signal than the creator's own texts: use them only to see what this kind of video allows where the creator's own texts leave a question open. Where they differ from the creator's texts, the creator wins. `voice` describes the creator, not these. Never copy them:\n" + near.map((e) => "- " + e.replace(/\n/g, " / ")).join("\n") : "",
    notes ? "HOW THIS CREATOR TALKS (the start of what is said in their videos; for word choice only, never copy it):\n" + notes : "",
    "IDEA (the user's text):\n" + text,
  ].filter(Boolean).join("\n\n");
}
/* any language a person names, kept to letters, spaces and a few marks so it cannot carry an instruction */
const anyLang = (v: unknown) => { const x = clip(v, 40); return /^[\p{L}][\p{L} ()'-]{1,39}$/u.test(x) ? x : ""; };

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors(req) });
  if (req.method !== "POST") return out(req, 405, { error: "method" });
  const o = req.headers.get("origin") || ""; if (o && !ORIGINS.some((r) => r.test(o))) return out(req, 403, { error: "origin" });
  let body: Record<string, unknown> = {}; try { body = await req.json(); } catch (_e) { return out(req, 400, { error: "bad_request" }); }
  const lang = LANG[String(body.lang || body.to || "en")] ? String(body.lang || body.to) : "en";
  const toName = LANG[String(body.to || "")] || anyLang(body.to) || LANG[lang];
  try {
    /* 10 Dec 2026 (owner message 13): the text engine's actions (run.ts); the old captions / spoken / selftest stay for installed app versions */
    if (body.action === "write" || body.action === "run" || body.action === "stop" || body.action === "study" || (body.action === "selftest" && body.v === 2)) {
      const deps = { who, take, userId, cors, clip, knowledgeSearch, legacyWrite: writeTexts };
      if (body.action === "write") return await runWrite(req, body, deps);
      if (body.action === "run") return await runGet(req, body, deps);
      if (body.action === "stop") return await runStop(req, body, deps);
      if (body.action === "study") return await runStudy(req, body, deps);
      return await runSelftest2(req, body, deps);
    }
    /* 9 Dec 2026: the deploy check (supabase/tx-after.sh): the same made-up creator (legacy.ts FIXTURE, no real account, no real data)
       written by the old prompt and by the new writer, on the live model; only callable with the transcription queue's tick */
    if (body.action === "selftest") {
      const url = Deno.env.get("SUPABASE_URL"), key = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
      const cfg = await fetch(url + "/rest/v1/tx_cfg?id=eq.1&select=tick", { headers: { apikey: key!, Authorization: "Bearer " + key } }).then((r) => r.ok ? r.json() : []).catch(() => []);
      if (!cfg?.[0]?.tick || req.headers.get("x-tick") !== cfg[0].tick) return out(req, 403, { error: "no" });
      const n = Math.max(1, Math.min(10, Number(body.n) || 10)), ex = FIXTURE.examples.slice(0, n);
      let before: string[] = [], beforeModel = "", beforeErr = "";
      try { const r = await geminiWrite(legacyRemixPrompt(ex, FIXTURE.brief, FIXTURE.taste, "en") + "\n\nReturn JSON {texts}.", OLD_MODELS, 0.2); before = parseTexts(r.raw).map((t) => clip(t, 600)); beforeModel = r.model; } catch (e) { beforeErr = String((e as Error).message || e); }
      const x: WriteIn = { brief: FIXTURE.brief, examples: FIXTURE.examples.map((t) => ({ screen: t })), taste: FIXTURE.taste, n, lang: "English", kind: "broll", say: clip(body.say, 300) };
      let after: string[] = [], afterModel = "", dropped = 0, afterErr = "";
      try { const w = await writeTexts(x); after = w.texts; afterModel = w.model; dropped = w.dropped; } catch (e) { afterErr = String((e as Error).message || e); }
      const kn = (await knowledgeFor("hook diabetes food weight")).length;
      return out(req, 200, { ok: true, before, beforeModel, beforeErr, after, afterModel, afterErr, dropped, knowledgePassages: kn, badBefore: before.filter((t) => /[—–]|\s-\s|\s\/\s/.test(t)).length, badAfter: after.filter((t) => /[—–]|\s-\s|\s\/\s/.test(t)).length });
    }
    if (body.action === "translate") {
      const text = clip(body.text, 6000); if (!text) return out(req, 400, { error: "bad_request" });
      /* ---- any language, 19 Dec 2026 (langs.ts): `to` is looked up in the allowlist (a code like "ja", or a full name of the list such
         as "Japanese" / "Türkçe", which is what installed app versions send). en / de / es keep the names they always had. What the
         client typed never reaches the prompt: a `to` that is not a language of the list answers 400 bad_lang, nothing counted.
         No `to` at all: the request's own language, as before. ---- */
      const picked = body.to == null || body.to === "" ? { code: LANG[lang] ? lang : "en", name: LANG[lang] || LANG.en } : pickLang(body.to);
      if (!picked) return out(req, 400, { error: "bad_lang" });
      const toName = LANG[picked.code] || picked.name;
      /* ---- end any language ---- */
      const sub = "ip:" + clip((req.headers.get("x-forwarded-for") || "").split(",")[0], 60) + ":" + clip((req.headers.get("authorization") || "").slice(-24), 24);
      if ((await take(sub, "translate", 20)) !== "ok") return out(req, 429, { error: "limit" });
      const r = await gemini([{ text: "Translate the following text into " + toName + ". Keep line breaks, keep names, handles and numbers as they are. Return JSON {text}.\n\n" + text }], TRANS, 4096);
      return out(req, 200, { ok: true, text: clip(r.text, 8000), lang: picked.code });
    }
    if (body.action === "profile") {
      const link = clip(body.link, 300); if (!/^https:\/\/([a-z0-9-]+\.)*(tiktok\.com\/@|instagram\.com\/)/i.test(link)) return out(req, 400, { error: "bad_link" });
      const sub = "ip:" + clip((req.headers.get("x-forwarded-for") || "").split(",")[0], 60);
      if ((await take(sub, "profile", 30)) !== "ok") return out(req, 429, { error: "limit" });
      const p = await profile(link); if (!p) return out(req, 400, { error: "bad_link" });
      return out(req, 200, { ok: true, profile: p });
    }
    if (body.action === "captions") {
      const w = await who(req, "captions"); if (!w.sub) return out(req, w.why ? 403 : 401, { error: w.why || "sign_in" });
      const clips = (Array.isArray(body.clips) ? body.clips : []).slice(0, 12).map((c: Record<string, unknown>) => ({ sec: Math.max(3, Math.min(60, Math.round(Number(c && c.sec) || 8))), style: clip(c && c.style, 40) || "general", like: Math.max(0, Math.round(Number(c && c.like) || 0)) }));
      if (!clips.length) return out(req, 400, { error: "bad_request" });
      if ((await take(w.sub, "captions", w.max)) !== "ok") return out(req, 429, { error: "limit" });
      /* 9 Dec 2026 (Emmanuel: "the text that it generates is nonsensical ... the texts don't fit the viral swipe file ... reimagine the
         whole thing ... instead of making it so complicated"): every mode now goes through one writer (write.ts): the creator's style, the
         swipe file's texts as real examples, Knowledge passages for today's topic, today's ask; cleaned and checked before they come back.
         The old modes ("remix": text N forced into the exact shape of example N) are gone; their examples are simply examples now. */
      const lens = clips.map((c) => Math.max(4, Math.round((c.sec - 1) * 2.5)));
      const x = writeIn(body, clips.length, lang, "broll", lens);
      const kq = [x.say, x.pocket, x.paste].filter(Boolean).join(" ");
      if (kq) x.knowledge = await knowledgeFor(kq);
      let texts: string[] = [], why = "";
      try { texts = (await writeTexts(x)).texts; } catch (e) { why = String((e as Error).message || e); console.error("captions", why); }
      if (!texts.some(Boolean)) return out(req, why === "busy" ? 429 : 502, { error: why === "busy" ? "busy" : "ai_failed", detail: clip(why, 300) });
      return out(req, 200, { ok: true, texts: clips.map((_c, i) => texts[i] || "") });
    }
    /* 30 Nov 2026 (Emmanuel: "for the people who do the spoken videos ... we click on spoken, and we immediately see text on screen ...
       they take viral text on screen, read it, and then they just freestyle the rest ... it learns from the inspo, from the playlists ...
       count the characters ... the words ... maximum length, minimum length"): texts on screen for talking videos, in the creator's
       voice and in the exact shape of the viral examples. */
    if (body.action === "spoken") {
      const w = await who(req, "spoken"); if (!w.sub) return out(req, w.why ? 403 : 401, { error: w.why || "sign_in" });
      if ((await take(w.sub, "spoken", w.max)) !== "ok") return out(req, 429, { error: "limit" });
      const n = Math.max(1, Math.min(12, Number(body.n) || 6));
      const x = writeIn(body, n, lang, "spoken", []);
      const kq = [x.say, x.pocket, x.paste].filter(Boolean).join(" ");
      if (kq) x.knowledge = await knowledgeFor(kq);
      const texts = (await writeTexts(x)).texts;
      if (!texts.length) return out(req, 502, { error: "ai_failed" });
      return out(req, 200, { ok: true, texts });
    }
    /* 30 Nov 2026 (Emmanuel: "just like Descript, I should be able to even see the transcript of my own video and edit based on the
       transcript ... auto cut pauses or auto cut filler words"): one part (at most ~70 s) of a recording's sound -> short phrases with
       their times, fillers and false starts marked. The phone finds the exact pauses itself; these times only say which words are where. */
    if (body.action === "transcribe") {
      const w = await who(req, "transcribe"); if (!w.sub) return out(req, w.why ? 403 : 401, { error: w.why || "sign_in" });
      const audio = String(body.audio || ""); if (!audio || audio.length > 9_000_000 || !/^[A-Za-z0-9+/=]+$/.test(audio.slice(0, 200))) return out(req, 400, { error: "bad_request" });
      if ((await take(w.sub, "transcribe", w.max)) !== "ok") return out(req, 429, { error: "limit" });
      const r = await gemini([{ inlineData: { mimeType: "audio/wav", data: audio } }, { text: [
        "Transcribe this recording word for word, in the language spoken. Do not translate, do not fix grammar.",
        "Split it into short phrases of 1 to 8 words at the natural pauses. For each phrase give `s` and `e` (start and end in seconds from the start of this recording, one decimal), `t` (the words) and `f` = true when the phrase is only a filler (um, uh, äh, ähm, eh, like, you know, also, halt) or a false start the speaker restarts right after.",
        "Return JSON {segs}." ].join("\n") }], SEGS, 8192);
      const segs = (Array.isArray(r?.segs) ? r.segs : []).slice(0, 400).map((g: Record<string, unknown>) => ({ s: Math.max(0, Number(g.s) || 0), e: Math.max(0, Number(g.e) || 0), t: clip(g.t, 200), f: !!g.f })).filter((g) => g.t && g.e >= g.s);
      return out(req, 200, { ok: true, segs });
    }
    /* 30 Nov 2026 (Emmanuel: "the person can literally just yap ... you would direct the yapping and cut it to something that has the
       potential to go viral ... a nice 60-second or 61-second video ... it's not just rewriting it, but ... editing it, the video"): the AI
       picks and orders the spoken phrases (never invents words), so the cut video says only what was really said. */
    if (body.action === "edit") {
      const w = await who(req, "edit"); if (!w.sub) return out(req, w.why ? 403 : 401, { error: w.why || "sign_in" });
      if ((await take(w.sub, "edit", w.max)) !== "ok") return out(req, 429, { error: "limit" });
      const segs = (Array.isArray(body.segs) ? body.segs : []).slice(0, 400).map((g: Record<string, unknown>, i: number) => ({ i, t: clip(g && g.t, 200), d: Math.max(0, Math.min(60, Number(g && g.d) || 0)) })).filter((g) => g.t);
      if (!segs.length) return out(req, 400, { error: "bad_request" });
      const target = Math.max(15, Math.min(90, Number(body.target) || 61));
      const exs = (Array.isArray(body.examples) ? body.examples : []).slice(0, 12).map((e: Record<string, unknown>) => clip(e && (e.screen || e.hook), 200)).filter(Boolean);
      const prompt = [
        "You are a short-video editor like Descript. A creator recorded themselves talking freely about the text on screen below. Their recording is split into numbered phrases with their length in seconds.",
        "Text on screen (shown for the whole video): " + clip(body.hook, 400),
        body.bio ? "The creator: " + clip(body.bio, 1500) : "",
        exs.length ? "Viral videos they learn from (texts on screen): " + exs.join(" | ") : "",
        "Phrases:\n" + segs.map((g) => g.i + ". (" + g.d.toFixed(1) + " s) " + g.t).join("\n"),
        "Choose which phrases to keep and in which order so the video is about " + target + " seconds (between " + (target - 6) + " and " + (target + 8) + "; shorter only when there is not enough good material) and has the best chance to go viral:",
        "- open with the strongest line (reading the text on screen out loud is a good start), get to the point fast;",
        "- drop mistakes, repeats, false starts, fillers, long tangents and anything that does not serve the story; keep each kept thought complete;",
        "- keep the speaker's order, except that you may move ONE strong phrase to the very start as the hook;",
        "- end on a punchline, a lesson or a line that makes people comment.",
        "Never invent words: only use the numbers. Return JSON {keep: [numbers in playing order], why: one short sentence}.",
      ].filter(Boolean).join("\n\n");
      const r = await gemini([{ text: prompt }], KEEP, 2048);
      const keep = (Array.isArray(r?.keep) ? r.keep : []).map((x: unknown) => Number(x)).filter((x: number, k: number, a: number[]) => Number.isInteger(x) && x >= 0 && x < segs.length && a.indexOf(x) === k);
      if (!keep.length) return out(req, 502, { error: "ai_failed" });
      return out(req, 200, { ok: true, keep, why: clip(r?.why, 300) });
    }
    if (body.action === "words") {
      const w = await who(req, "words"); if (!w.sub) return out(req, w.why ? 403 : 401, { error: w.why || "sign_in" });
      const link = clip(body.link, 400);
      /* 27 Dec 2026 (night, Emmanuel, with a screenshot of "YouTube works only for the owner here": "Open this up so other people
         can also use it ... we can give them like daily limits"): one YouTube video for every member. The AI listens to the video
         itself, which costs the owner's AI budget far more than a short clip, so it has its own small counter (5 a day each; the
         owner is counted and never stopped) and only the first 15 minutes are heard. A whole channel stays on the owner's queue. */
      const ytm = /^https:\/\/(?:(?:www|m|music)\.)?(?:youtube\.com\/(?:watch\?(?:[^#\s]*&)?v=|shorts\/|live\/|embed\/)|youtu\.be\/)([\w-]{11})(?![\w-])/i.exec(link);
      if (ytm) {
        if ((await take(w.sub, "ytwords", 5)) !== "ok") return out(req, 429, { error: "limit" });
        const url = "https://www.youtube.com/watch?v=" + ytm[1]; let title = "", author = "";
        try { const o = await fetch("https://www.youtube.com/oembed?format=json&url=" + encodeURIComponent(url), { signal: tmo(8_000) }); if (o.ok) { const j = await o.json(); title = clip(j?.title, 300); author = clip(j?.author_name, 80); } } catch (_e) { /* the words matter, the title is extra */ }
        let r: { transcript?: string; onscreen?: string };
        try {
          r = await gemini([{ fileData: { fileUri: url }, videoMetadata: { startOffset: "0s", endOffset: YT_SECS + "s" } }, { text: [
            "Write down the words of this video exactly, in the video's own language. Do not translate, do not summarise, do not add anything.",
            "`transcript`: every spoken word, in order, as sentences in short paragraphs (empty if nobody speaks).",
            "`onscreen`: the titles and captions shown on screen, one line per piece, in order, without repeating the same line (empty if there is none).",
            "Return JSON." ].join("\n") }], WORDS, 16384);
        } catch (e) { if (String((e as Error).message) === "busy") throw e; return out(req, 422, { error: "yt_unreadable" }); }
        return out(req, 200, { ok: true, caption: title, author, handle: "", views: 0, thumb: "https://i.ytimg.com/vi/" + ytm[1] + "/hqdefault.jpg", transcript: clip(r.transcript, 24000), onscreen: clip(r.onscreen, 3000), transcribed: true, secs: YT_SECS });
      }
      if (!/^https:\/\/([a-z0-9-]+\.)*(tiktok\.com|instagram\.com)\//i.test(link)) return out(req, 400, { error: "bad_link" });
      if ((await take(w.sub, "words", w.max)) !== "ok") return out(req, 429, { error: "limit" });
      /* 16 Dec 2026 (swipe-share): the reply also carries `views` (the page's play count, 0 when unknown) and `handle`, so a shared
         video is saved into the Swipe file with its numbers and its creator kept as a reference */
      const vi = { views: 0 }, m = await meta(link), v = /tiktok\.com/i.test(link) ? await tiktokVideo(link, vi) : null;
      if (!v) return out(req, 200, { ok: true, caption: clip(m.title, 2200), author: clip(m.author || m.handle, 80), handle: clip(m.handle, 80), views: vi.views, thumb: m.thumb || "", transcript: "", onscreen: "", transcribed: false });
      const r = await gemini([{ inlineData: { mimeType: v.mime, data: v.b64 } }, { text: [
        "Write down the words of this short video exactly, in the video's own language. Do not translate, do not summarise, do not add anything.",
        "`transcript`: every spoken word, in order, as sentences (empty if nobody speaks).",
        "`onscreen`: every piece of text shown on screen (captions burned into the video, titles, stickers), one line per piece, in order, without repeating the same line (empty if there is none).",
        ...(body.watch === true ? SEEN_ASK : []),
        "Return JSON." ].join("\n") }], body.watch === true ? WORDS_SEEN : WORDS, body.watch === true ? 6144 : 4096);
      /* what was seen goes back as numbers and short lines; the phone and ai-media clean it again (remix-core seenOf) */
      const seen = body.watch === true ? { sec: Math.max(0, Math.min(600, +r.sec || 0)), timed: (Array.isArray(r.timed) ? r.timed : []).slice(0, 80).map((q: any) => ({ t: Math.max(0, Math.min(600, +q?.t || 0)), text: clip(q?.text, 240) })),
        cuts: (Array.isArray(r.cuts) ? r.cuts : []).slice(0, 40).map((c: any) => +c || 0), energy: clip(r.energy, 12), frame: clip(r.frame, 600),
        moves: (Array.isArray(r.moves) ? r.moves : []).slice(0, 12).map((q: any) => ({ t: Math.max(0, Math.min(600, +q?.t || 0)), what: clip(q?.what, 90) })).filter((q: { what: string }) => q.what) } : undefined;
      return out(req, 200, { ok: true, caption: clip(m.title, 2200), author: clip(m.author || m.handle, 80), thumb: m.thumb || "", transcript: clip(r.transcript, 8000), onscreen: clip(r.onscreen, 3000), transcribed: true, handle: clip(m.handle, 80), views: vi.views, ...(seen ? { seen } : {}) });
    }
    /* 16 Dec 2026 (Emmanuel: "I can easily translate it into German and also remix it so it sounds something like how I write stuff,
       Now that doesn't take any guessing game"): one saved text rewritten in the person's own voice, learned from up to 5 of their own
       captions. Same meaning, same length, same language; nothing invented. Every signed-in member, counted like "words". An empty
       text answers bad_request before anything is counted (the phone asks that way whether this action exists). */
    if (body.action === "remix") {
      const text = clip(body.text, 3000); if (!text) return out(req, 400, { error: "bad_request" });
      const samples = (Array.isArray(body.samples) ? body.samples : []).slice(0, 5).map((s) => clip(s, 600)).filter(Boolean);
      const w = await who(req, "words"); if (!w.sub) return out(req, w.why ? 403 : 401, { error: w.why || "sign_in" });
      if ((await take(w.sub, "remix", w.max)) !== "ok") return out(req, 429, { error: "limit" });
      const r = await gemini([{ text: [
        "Rewrite the TEXT below so it sounds like the PERSON wrote it themselves.",
        "Keep the meaning, the order of the ideas and roughly the same length (number of lines and words). Keep the TEXT's language.",
        "Take only the voice from the person's own captions: their word choice, sentence length, casing, punctuation, emoji habits, slang.",
        "Do not add facts, numbers, names, claims or hashtags that are not in the TEXT. No dashes as separators. Return JSON {text}.",
        samples.length ? "The person's own captions:\n" + samples.map((s, i) => (i + 1) + ". " + s).join("\n") : "No captions given: write it plain, casual and short, like a text message.",
        "TEXT:\n" + text,
      ].join("\n\n") }], TRANS, 4096);
      const t = clip(r?.text, 4000); if (!t) return out(req, 502, { error: "ai_failed" });
      return out(req, 200, { ok: true, text: t });
    }
    /* 16 Dec 2026 (Emmanuel: "leaving it up to the AI to come up with text has not been working, but I'm pretty sure we can just automate
       the things that humans used to do ... select him so that now when I paste in my text ... it will convert it into something he would
       write"): "Write like". The phone sends the text and up to 25 real texts of ONE creator from the person's Swipe file (text on screen
       first, then hooks, then how videos open, most viewed first; studio/creator-style-core.js). Three options come back; one that only
       repeats an example or the text itself is dropped here in code. An empty text answers bad_request before anything is counted. */
    if (body.action === "style") {
      const text = clip(body.text, 2000); if (!text) return out(req, 400, { error: "bad_request" });
      const examples = (Array.isArray(body.examples) ? body.examples : []).slice(0, 25).map((e) => clip(e, 400)).filter(Boolean);
      const notes = clip(body.notes, 3000);
      /* `near` (optional): texts of other creators from the playlist this creator is in, sent only when the person asks for it */
      const near = (Array.isArray(body.near) ? body.near : []).slice(0, 10).map((e) => clip(e, 300)).filter(Boolean);
      if (!examples.length) return out(req, 400, { error: "no_examples" });
      const w = await who(req, "words"); if (!w.sub) return out(req, w.why ? 403 : 401, { error: w.why || "sign_in" });
      if ((await take(w.sub, "style", w.max)) !== "ok") return out(req, 429, { error: "limit" });
      const whoIs = clip(body.who, 60).replace(/[^\p{L}\p{N} @._-]/gu, ""), to = body.to ? (LANG[String(body.to)] || anyLang(body.to)) : "";
      const g = await geminiWrite(stylePrompt(text, examples, notes, whoIs, to, near), WRITE_MODELS, 0.8, STYLE);
      let r: { options?: unknown; voice?: unknown } = {}; try { r = JSON.parse(String(g.raw)); } catch (_e) { /* not JSON: no options */ }
      const flat = (v: unknown) => String(v == null ? "" : v).replace(/\s+/g, " ").trim().toLowerCase(), used = new Set(examples.concat(near).map(flat).concat([flat(text)]));
      const options: string[] = [];
      for (const o of (Array.isArray(r.options) ? r.options : [])) {
        const v = clip(o, 600).replace(/^["“„”]+|["“”]+$/g, "").trim(), k = flat(v);
        if (!k || used.has(k) || options.length >= 3) continue;
        used.add(k); options.push(v);
      }
      if (!options.length) return out(req, 502, { error: "ai_failed" });
      return out(req, 200, { ok: true, options, voice: clip(r.voice, 700) });
    }
    if (body.action === "fill") {
      if (!(await isOwner(req))) return out(req, 403, { error: "owner_only" });
      if ((await take("owner", "fill", 100)) !== "ok") return out(req, 429, { error: "limit" });
      const link = clip(body.link, 400); if (!/^https:\/\/([a-z0-9-]+\.)*(tiktok\.com|instagram\.com)\//i.test(link)) return out(req, 400, { error: "bad_link" });
      const m = await meta(link); let transcript = clip(body.transcript, 8000), transcribed = false;
      const parts: unknown[] = [], vi = { views: 0 };
      if (!transcript && /tiktok\.com/i.test(link)) { const v = await tiktokVideo(link, vi); if (v) { parts.push({ inlineData: { mimeType: v.mime, data: v.b64 } }); transcribed = true; } }
      parts.push({ text: [
        "You help a content creator study a viral short video so they can make their own version.",
        "Creator: " + clip(m.author || m.handle, 80) + ". Caption: " + clip(m.title, 400) + ".",
        transcript ? "Transcript (given by the user):\n" + transcript : transcribed ? "Transcribe the spoken words of the attached video word for word (and any text on screen in [brackets]) into `transcript`." : "No transcript is available; leave `transcript` empty and work from the caption only.",
        "Then fill: `hook` = the first line that stops the scroll (as said or shown); `strategy` = 3 to 6 short steps describing the structure of the video (what happens in order, one short sentence each, no fluff); `why` = one or two sentences on why it works.",
        "Write `hook`, `strategy` and `why` in " + LANG[lang] + ". Keep `transcript` in the video's own language. Return JSON.",
      ].join("\n") });
      const r = await gemini(parts, FILL, 4096);
      return out(req, 200, { ok: true, meta: { thumb: m.thumb || "", author: m.author || "", handle: m.handle || "", title: m.title || "" }, transcript: transcript || clip(r.transcript, 8000), transcribed: transcribed && !!clip(r.transcript, 10), hook: clip(r.hook, 300), strategy: (Array.isArray(r.strategy) ? r.strategy : []).map((s: unknown) => clip(s, 200)).filter(Boolean).slice(0, 6), why: clip(r.why, 400), views: vi.views });
    }
    return out(req, 400, { error: "bad_action" });
  } catch (e) {
    const msg = String((e as Error).message || e);
    return out(req, msg === "busy" ? 429 : msg === "not_configured" ? 503 : 502, { error: msg.split(" ")[0] });
  }
});
