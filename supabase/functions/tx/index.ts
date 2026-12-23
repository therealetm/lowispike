// LOWiSPIKE · tx: the owner's transcription queue (4 Dec 2026).
// Emmanuel: "I have the TikTok transcribing individual videos. But also I can send in bulk videos ... I can also just send a profile link,
// and then that happens in the backend, and creates me the PDF ... the option to either download or copy the transcript of the YouTube
// channel." Only the app owner (public.is_app_owner()) can use it; tables tx_jobs / tx_items / tx_cfg (supabase/tx/tx_queue_20261204.sql).
//   POST {action:"start", text, want, how?}  text = one or many links (auto-detected), want = 50 | 100 | 200 | 0 (all) for channel/playlist links;
//                                      how:"full" (23 Dec 2026) keeps caption, said, on screen and shown for TikTok / Instagram links
//   POST {action:"list"}               the owner's jobs, counts, Google's wait (if any)
//   POST {action:"text", id}           the finished transcripts of a job (for Copy and the PDF)
//   POST {action:"retry"|"stop"|"remove", id}   ·  {action:"items", id}  ·  {action:"skip"|"retry", id, url} one video
//   POST {action:"fromvideo", id, url?} (19 Dec 2026)  the words from the video file itself: the failed videos of a job (or the one with
//                                      this url) go back in the queue on the "fetch" route (see FROMVIDEO below). start takes how:"video" too.
//   POST {action:"tick"} + x-tick       the one-minute cron (and a kick after start): lists channels, transcribes, saves after each part.
// Free only: it uses the app's existing Gemini key (no paid service, no fallback). When Google answers with its limit (429), everything
// waits: until Google's daily reset (midnight Pacific) when the limit is the daily one, else for the delay Google gives (or 60 s).
// YouTube: Gemini watches the YouTube link itself, 10 minutes per call (5 when the words do not fit), so long videos are written down in
// full, not summarised. YouTube does not let this server read its captions page (tested 4 Dec 2026), so Tube2Note's caption step
// cannot run here; its link handling (video / playlist / channel) is what this follows. TikTok: the video file (as studio-ai "words").
// Instagram: best effort; when Instagram does not share the video, the caption is kept and marked "caption only".
// 23 Dec 2026 (Emmanuel: "the knowledge of the links lives in my app ... a simple click so I can export the whole knowledge"; the recipe
// videos he collects often have music and text on screen, nobody speaks): start takes how:"full" for short videos (TikTok, Instagram).
// Such an item keeps the caption, what is said, the text on screen and what is shown (FULL below); without the video file the caption
// alone is kept ("caption only"). Every other job is written down exactly as before.
// 23 Dec 2026, evening (Emmanuel: "This has been stuck for an hour or two. Let me click in and see which video"): video 33 of 91 stopped
// the whole queue. Its title was cut at 300 characters in the middle of an emoji, the database refuses such text, the run ended there,
// nothing was counted and the next minute began with the same video. Now: text is repaired before it is saved (sound), an attempt is
// counted before the work starts, an error costs only its own video, a video that failed goes behind the untried ones, and every
// download has a time limit that also covers the body. New for the owner: {action:"items", id}, and {action:"skip"|"retry", id, url}.
const SB = Deno.env.get("SUPABASE_URL")!, SR = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, ANON = Deno.env.get("SUPABASE_ANON_KEY")!;
const MODELS = (Deno.env.get("GEMINI_MODEL") || "gemini-3.5-flash-lite,gemini-3.1-flash-lite,gemini-2.5-flash-lite").split(",").map((s) => s.trim()).filter(Boolean);
const ORIGINS = [/^https:\/\/therealetm\.github\.io$/, /^https:\/\/(www\.)?lowispike\.com$/, /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/, /^capacitor:\/\/localhost$/];
const UA = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Safari/605.1.15";
const YT = { client: { clientName: "WEB", clientVersion: "2.20241126.01.00", hl: "en" } };
const MAX_VIDEO = 18 * 1024 * 1024, MAX_TRIES = 4, ALL = 5000, BUDGET = 40_000, WALL = 135_000, PAGE_MS = 20_000, FILE_MS = 45_000;

function cors(req: Request): Record<string, string> {
  const o = req.headers.get("origin") || "";
  return { "Access-Control-Allow-Origin": ORIGINS.some((r) => r.test(o)) ? o : "https://therealetm.github.io", "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type", "Access-Control-Allow-Methods": "POST, OPTIONS", Vary: "Origin" };
}
const out = (req: Request, status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { ...cors(req), "Content-Type": "application/json" } });
/* half an emoji (a cut in the middle of one) and NUL are not text for the database */
const sound = (s: string) => s.replace(/\u0000/g, "").replace(/[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/g, "");
const clip = (s: unknown, n: number) => sound(sound(String(s == null ? "" : s)).trim().slice(0, n));
const now = () => new Date().toISOString();

// ---- database (service role) ----
async function db(path: string, init: { method?: string; body?: unknown; prefer?: string } = {}) {
  const r = await fetch(SB + "/rest/v1/" + path, { method: init.method || "GET", headers: { apikey: SR, Authorization: "Bearer " + SR, "Content-Type": "application/json", Prefer: init.prefer || "return=representation" }, body: init.body === undefined ? undefined : JSON.stringify(init.body, (_k, v) => typeof v === "string" ? sound(v) : v) });
  const t = await r.text(); if (!r.ok) throw new Error("db " + r.status + " " + t.slice(0, 200));
  return t ? JSON.parse(t) : null;
}
const patchJob = (id: string, b: Record<string, unknown>) => db("tx_jobs?id=eq." + id, { method: "PATCH", body: { ...b, updated_at: now() }, prefer: "return=minimal" });
const patchItem = (id: number, b: Record<string, unknown>) => db("tx_items?id=eq." + id, { method: "PATCH", body: { ...b, updated_at: now() }, prefer: "return=minimal" });
async function recount(job: string) {
  const rows: { status: string }[] = await db("tx_items?job=eq." + job + "&select=status");
  const done = rows.filter((r) => r.status === "done").length, failed = rows.filter((r) => r.status === "failed").length;
  return { total: rows.length, done, failed, left: rows.length - done - failed };
}

async function ownerId(req: Request): Promise<string> {
  const auth = req.headers.get("authorization") || ""; if (!/^Bearer\s+\S+/.test(auth)) return "";
  try {
    const r = await fetch(SB + "/rest/v1/rpc/is_app_owner", { method: "POST", headers: { apikey: ANON, Authorization: auth, "Content-Type": "application/json" }, body: "{}" });
    if (!r.ok || (await r.json()) !== true) return "";
    const u = await fetch(SB + "/auth/v1/user", { headers: { apikey: ANON, Authorization: auth } }); if (!u.ok) return "";
    const j = await u.json(); return typeof j?.id === "string" ? j.id : "";
  } catch (_e) { return ""; }
}

// ---- links: one box, everything detected (the app shows the same detection before the button is pressed) ----
type Vid = { platform: string; url: string; vid: string };
function parse(text: string) {
  const found = String(text || "").match(/(?:https?:\/\/)?(?:[a-z0-9-]+\.)*(?:youtube\.com|youtu\.be|tiktok\.com|instagram\.com)\/[^\s<>"']*/gi) || [];
  const videos: Vid[] = [], lists: { kind: string; url: string; id: string }[] = [], profiles: string[] = [], seen = new Set<string>();
  for (let raw of found) {
    raw = raw.replace(/[),.;!?]+$/, ""); if (!/^https?:/i.test(raw)) raw = "https://" + raw;
    let u: URL; try { u = new URL(raw); } catch (_e) { continue; }
    const h = u.hostname.replace(/^(www|m|music)\./, ""), p = u.pathname;
    let m: RegExpExecArray | null, v: Vid | null = null;
    if (h === "youtu.be" && (m = /^\/([\w-]{11})/.exec(p))) v = { platform: "youtube", vid: m[1], url: "https://www.youtube.com/watch?v=" + m[1] };
    else if (h.endsWith("youtube.com")) {
      const id = u.searchParams.get("v") || ((m = /^\/(?:shorts|live|embed|v)\/([\w-]{11})/.exec(p)) ? m[1] : "");
      const list = u.searchParams.get("list") || "";
      if (/^[\w-]{11}$/.test(id)) v = { platform: "youtube", vid: id, url: "https://www.youtube.com/watch?v=" + id };
      else if (/^[\w-]{10,64}$/.test(list)) { const k = "pl:" + list; if (!seen.has(k)) { seen.add(k); lists.push({ kind: "playlist", id: list, url: "https://www.youtube.com/playlist?list=" + list }); } continue; }
      else if ((m = /^\/(@[\w.\-%]+|channel\/UC[\w-]{22}|c\/[\w.\-%]+|user\/[\w.\-%]+)/.exec(p))) { const url = "https://www.youtube.com/" + m[1]; const k = "ch:" + url.toLowerCase(); if (!seen.has(k)) { seen.add(k); lists.push({ kind: "channel", id: m[1], url }); } continue; }
    } else if (h.endsWith("tiktok.com")) {
      if ((m = /^\/@([\w.]+)\/(?:video|photo)\/(\d+)/.exec(p))) v = { platform: "tiktok", vid: m[2], url: "https://www.tiktok.com/@" + m[1] + "/video/" + m[2] };
      else if (/^(vm|vt)\./.test(u.hostname) || /^\/t\/\w+/.test(p)) v = { platform: "tiktok", vid: "", url: u.origin + p };
      else if ((m = /^\/@([\w.]+)\/?$/.exec(p))) { profiles.push("https://www.tiktok.com/@" + m[1]); continue; }
    } else if (h.endsWith("instagram.com")) {
      if ((m = /^\/(?:[\w.]+\/)?(reel|reels|p|tv)\/([\w-]+)/.exec(p))) v = { platform: "instagram", vid: m[2], url: "https://www.instagram.com/" + (m[1] === "p" ? "p" : "reel") + "/" + m[2] + "/" };
      else if ((m = /^\/([\w.]+)\/?$/.exec(p))) { profiles.push("https://www.instagram.com/" + m[1] + "/"); continue; }
    }
    if (v && !seen.has(v.url)) { seen.add(v.url); videos.push(v); }
  }
  return { videos, lists, profiles };
}

// ---- YouTube: the channel's or playlist's videos, newest first (YouTube's own web API, no key) ----
async function ytBrowse(body: Record<string, unknown>) {
  const r = await fetch("https://www.youtube.com/youtubei/v1/browse?prettyPrint=false", { method: "POST", headers: { "Content-Type": "application/json", "User-Agent": UA }, body: JSON.stringify({ context: YT, ...body }) });
  if (!r.ok) throw new Error("youtube " + r.status); return await r.json();
}
function ytVideos(j: unknown) {
  const res: { vid: string; title: string; secs: number | null }[] = []; let token = "";
  const dur = (s: string) => { const p = s.split(":").map(Number); return p.some(isNaN) ? null : p.reduce((a, b) => a * 60 + b, 0); };
  const walk = (o: any) => {
    if (Array.isArray(o)) { for (const x of o) walk(x); return; }
    if (!o || typeof o !== "object") return;
    if (o.lockupViewModel && o.lockupViewModel.contentId) {
      const l = o.lockupViewModel, s = JSON.stringify(l), d = /"text":"(\d{1,2}(?::\d\d){1,2})"/.exec(s);
      res.push({ vid: l.contentId, title: clip(l?.metadata?.lockupMetadataViewModel?.title?.content, 300), secs: d ? dur(d[1]) : null }); return;
    }
    if (o.shortsLockupViewModel) {   /* a Short (the channel's Shorts list): at most 3 minutes, so one AI call */
      const l = o.shortsLockupViewModel, vid = l?.onTap?.innertubeCommand?.reelWatchEndpoint?.videoId;
      if (vid) res.push({ vid, title: clip(l?.overlayMetadata?.primaryText?.content || String(l.accessibilityText || "").replace(/, [\d.,]+\s*\w* views.*$/i, ""), 300), secs: 180 });
      return;
    }
    if (o.playlistVideoRenderer && o.playlistVideoRenderer.videoId) {
      const p = o.playlistVideoRenderer; res.push({ vid: p.videoId, title: clip(p?.title?.runs?.[0]?.text || p?.title?.simpleText, 300), secs: Number(p.lengthSeconds) || null }); return;
    }
    if (o.continuationCommand && o.continuationCommand.token) token = o.continuationCommand.token;
    for (const k in o) walk(o[k]);
  };
  walk(j); return { res, token };
}
async function ytChannel(url: string): Promise<{ id: string; title: string }> {
  const m = /channel\/(UC[\w-]{22})/.exec(url);
  const h = await (await fetch(url, { headers: { "User-Agent": UA, "Accept-Language": "en" } })).text();
  const id = m ? m[1] : ((/"externalId":"(UC[\w-]{22})"/.exec(h) || /<link rel="canonical" href="https:\/\/www\.youtube\.com\/channel\/(UC[\w-]{22})"/.exec(h) || [])[1] || "");
  const title = ((/<meta property="og:title" content="([^"]*)"/.exec(h) || [])[1] || "").replace(/&amp;/g, "&").replace(/&#39;/g, "'").replace(/&quot;/g, '"');
  return { id, title };
}
async function ytTitle(url: string) {
  try { const r = await fetch("https://www.youtube.com/oembed?format=json&url=" + encodeURIComponent(url)); if (!r.ok) return ""; const j = await r.json(); return clip(j.title, 300) + (j.author_name ? " · " + clip(j.author_name, 80) : ""); } catch (_e) { return ""; }
}

// ---- Gemini (free key of the app); every failure says what it was, so the queue can wait or mark the video ----
type Gem = { ok: true; text: string; finish: string } | { ok: false; kind: "quota" | "unreadable" | "fail"; wait?: number; daily?: boolean; msg: string };
function untilPacificMidnight() {
  const p = Object.fromEntries(new Intl.DateTimeFormat("en-US", { timeZone: "America/Los_Angeles", hour12: false, hour: "2-digit", minute: "2-digit", second: "2-digit" }).formatToParts(new Date()).map((x) => [x.type, x.value]));
  const sec = (Number(p.hour) % 24) * 3600 + Number(p.minute) * 60 + Number(p.second);
  return (86400 - sec + 60) * 1000;
}
async function gemini(parts: unknown[], maxOut: number, lowRes = false, ms = 110_000): Promise<Gem> {
  const key = Deno.env.get("GEMINI_API_KEY") || ""; if (!key) return { ok: false, kind: "fail", msg: "The app has no AI key set up." };
  for (const model of MODELS) {
    let r: Response;
    try {
      r = await fetch("https://generativelanguage.googleapis.com/v1beta/models/" + encodeURIComponent(model) + ":generateContent", { signal: AbortSignal.timeout(ms), method: "POST", headers: { "Content-Type": "application/json", "x-goog-api-key": key },
        body: JSON.stringify({ contents: [{ role: "user", parts }], generationConfig: { temperature: 0, maxOutputTokens: maxOut, ...(lowRes ? { mediaResolution: "MEDIA_RESOLUTION_LOW" } : {}) } }) });
    } catch (e) { return { ok: false, kind: "fail", msg: String((e as Error)?.name) === "TimeoutError" ? "slow" : "No connection to the AI." }; }
    const t = await r.text(); let j: any = {}; try { j = JSON.parse(t); } catch (_e) { /* not JSON */ }
    const msg = clip(j?.error?.message || t, 300);
    if (r.status === 404 || (r.status === 400 && /not found|not supported|unknown model/i.test(msg))) continue;
    if (r.status === 429) {
      const det = JSON.stringify(j?.error?.details || []), delay = /"retryDelay":"(\d+(?:\.\d+)?)s"/.exec(det);
      const daily = /PerDay|per day|daily/i.test(det + " " + msg);
      return { ok: false, kind: "quota", daily, wait: daily ? untilPacificMidnight() : delay ? Math.ceil(Number(delay[1]) + 2) * 1000 : 60_000, msg };
    }
    if (r.status === 400 || r.status === 403) return { ok: false, kind: "unreadable", msg };
    if (!r.ok) return { ok: false, kind: "fail", wait: 60_000, msg: "AI error " + r.status };
    const c = j?.candidates?.[0] || {};
    if (c.finishReason && /SAFETY|RECITATION|PROHIBITED|BLOCKLIST/.test(c.finishReason)) return { ok: false, kind: "unreadable", msg: "The AI refused this part (" + c.finishReason + ")." };
    return { ok: true, text: (c?.content?.parts || []).map((p: { text?: string }) => p.text || "").join("").trim(), finish: c.finishReason || "" };
  }
  return { ok: false, kind: "fail", msg: "No AI model answered." };
}
const SAY = "Write down every word that is spoken in this video, exactly as said, in the video's own language. Do not translate, summarise, shorten or add anything. Plain text in paragraphs, no timestamps, no speaker names, no headings, no comments. If nobody speaks, answer with an empty reply.";

const SEE = "Watch this short video and write down three things. Do not translate, do not summarise and do not add anything that is not in the video. Answer in exactly this form, with these three headings in capitals, in plain text, with no other headings and no timestamps:\nSPOKEN:\nevery word that is spoken, exactly as said, in the video's own language. Write - if nobody speaks.\nON SCREEN:\nevery text that is shown on screen (titles, lists, amounts, steps, labels), each one once, in the order it appears, in its own language. Write - if there is none.\nSHOWN:\nwhat is done in the video, step by step, one short line per step, in English, naming the things and the amounts that can be seen. At most 15 lines.";
/* FULL (23 Dec 2026): the saved text of a how:"full" item: the caption first, then the AI's three parts as it wrote them */
function fullText(caption: string, seen: string): string {
  return [caption ? "CAPTION:\n" + caption : "", seen].filter(Boolean).join("\n\n");
}

// ---- TikTok / Instagram video files (best effort, as studio-ai "words") ----
async function fileB64(src: string, headers: Record<string, string>) {
  const r = await fetch(src, { signal: AbortSignal.timeout(FILE_MS), headers: { "User-Agent": UA, Range: "bytes=0-", ...headers } }); if (!r.ok && r.status !== 206) return null;   /* the limit runs on while the body is read */
  if (Number(r.headers.get("content-length") || 0) > MAX_VIDEO) { await r.body?.cancel().catch(() => {}); return "big"; }
  const b = new Uint8Array(await r.arrayBuffer()); if (!b.length) return null; if (b.length > MAX_VIDEO) return "big";
  let s = ""; for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode(...b.subarray(i, i + 0x8000));
  return btoa(s);
}
async function tiktok(link: string): Promise<{ b64: string | null; title: string; desc?: string }> {
  try {
    let r = await fetch(link, { signal: AbortSignal.timeout(PAGE_MS), headers: { "User-Agent": UA, "Accept-Language": "en" }, redirect: "follow" }); if (!r.ok) return { b64: null, title: "" };
    const cookies = (r.headers.get("set-cookie") || "").split(/,(?=\s*[A-Za-z0-9_-]+=)/).map((c) => c.split(";")[0].trim()).filter(Boolean).join("; ");
    const h = await r.text(), m = /<script id="__UNIVERSAL_DATA_FOR_REHYDRATION__"[^>]*>([\s\S]*?)<\/script>/.exec(h);
    const it = m ? JSON.parse(m[1])?.__DEFAULT_SCOPE__?.["webapp.video-detail"]?.itemInfo?.itemStruct : null;
    const title = clip((it?.author?.uniqueId ? "@" + it.author.uniqueId + ": " : "") + (it?.desc || ""), 300), src = it?.video?.playAddr || it?.video?.downloadAddr || "";
    const desc = clip(it?.desc || "", 4000);
    if (!/^https:\/\//.test(src)) return { b64: null, title, desc };
    const b = await fileB64(src, { Referer: "https://www.tiktok.com/", Cookie: cookies }).catch(() => null);   /* the file did not come: the caption is still here */
    return { b64: b === "big" ? "big" : b, title, desc };
  } catch (_e) { return { b64: null, title: "" }; }
}
async function instagram(link: string): Promise<{ b64: string | null; caption: string; title: string }> {
  try {
    const code = (/\/(?:reel|p)\/([\w-]+)/.exec(link) || [])[1]; if (!code) return { b64: null, caption: "", title: "" };
    const h = await (await fetch("https://www.instagram.com/p/" + code + "/embed/captioned/", { signal: AbortSignal.timeout(PAGE_MS), headers: { "User-Agent": UA, "Accept-Language": "en" } })).text();
    const un = (s: string) => s.replace(/\\u0026/g, "&").replace(/\\\//g, "/").replace(/&amp;/g, "&");
    const vu = /"video_url\\?":\\?"([^"\\]+(?:\\.[^"\\]*)*)/.exec(h), user = (/class="UsernameText">([^<]+)</.exec(h) || [])[1] || "";
    const cap = ((/<div class="Caption">([\s\S]*?)<div class="CaptionComments"/.exec(h) || [])[1] || "").replace(/<br\s*\/?>/g, "\n").replace(/<[^>]+>/g, "").replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, "&").trim();
    let b64: string | null = null; if (vu) b64 = await fileB64(un(vu[1]).replace(/\\/g, ""), { Referer: "https://www.instagram.com/" }).catch(() => null);
    return { b64, caption: clip(cap.replace(new RegExp("^" + user.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")), "").trim(), 4000), title: clip((user ? "@" + user + ": " : "") + cap.replace(/\s+/g, " "), 200) };
  } catch (_e) { return { b64: null, caption: "", title: "" }; }
}

// ---- the queue ----
async function setWait(g: { wait?: number; daily?: boolean }) {
  const until = new Date(Date.now() + (g.wait || 60_000)).toISOString();
  await db("tx_cfg?id=eq.1", { method: "PATCH", body: { wait_until: until, wait_kind: g.daily ? "reset" : "retry", busy_until: now() }, prefer: "return=minimal" });
}
/* one item, one step (a YouTube part, or a whole TikTok/Instagram video). Returns "wait" when Google's limit stops everything. */
async function step(it: any, job: any): Promise<"ok" | "wait"> {
  const fail = async (msg: string, hard = false) => {
    const tries = it.tries;   /* counted by tick before the work began */
    if (hard || tries >= MAX_TRIES) await patchItem(it.id, { status: it.text ? "done" : "failed", error: clip(msg, 300) + (it.text ? " (the rest is missing)" : ""), tries, how: it.text ? "partial" : it.how });
    else await patchItem(it.id, { tries, error: clip(msg, 300) });
  };
  if (it.how === "fetch") return await fromVideo(it, job, fail);   /* 19 Dec 2026: the words from the video file itself */
  if (it.platform === "youtube") {
    if (!it.title) { const t = await ytTitle(it.url); if (t) { it.title = t; await patchItem(it.id, { title: t }); } }
    const start = it.next_at, end = it.secs ? Math.min(start + it.step, it.secs) : start + it.step;
    if (it.secs && start >= it.secs || start >= 6 * 3600) { await patchItem(it.id, { status: "done", how: "spoken", error: start >= 6 * 3600 ? "Only the first 6 hours" : "" }); return "ok"; }
    await patchJob(job.id, { note: clip(it.title || it.url, 200) + (start ? " · from " + Math.floor(start / 60) + " min" : "") });
    const g = await gemini([{ fileData: { fileUri: it.url }, videoMetadata: { startOffset: start + "s", endOffset: end + "s" } }, { text: SAY }], 16384, true, left());
    if (!g.ok) {
      if (g.kind === "quota") { await setWait(g); return "wait"; }
      if (g.kind === "unreadable") {
        if (start > 0 && !it.secs) { await patchItem(it.id, { status: "done", how: "spoken", error: "" }); return "ok"; }   /* asked past the end: the video is finished */
        await fail(start > 0 ? "YouTube stopped at " + Math.floor(start / 60) + " min: " + g.msg : "YouTube did not let the AI watch this video (private, members-only, age-limited or too new): " + g.msg, true); return "ok";
      }
      if (g.msg === "slow" && it.step > 120) { await patchItem(it.id, { step: Math.max(120, Math.floor(it.step / 2)), tries: it.tries - 1 }); return "ok"; }   /* the AI took too long: smaller parts */
      await fail(g.msg === "slow" ? "The AI took too long on this video." : g.msg); return "ok";
    }
    if (!g.text && start > 0 && !it.secs) { await patchItem(it.id, { status: "done", how: "spoken", tries: 0, error: "" }); return "ok"; }   /* nothing after the end */
    if (g.finish === "MAX_TOKENS" && it.step > 150) { await patchItem(it.id, { step: Math.floor(it.step / 2), tries: it.tries - 1 }); return "ok"; }   /* too many words for one answer: smaller parts */
    const text = it.text + (it.text && g.text ? "\n\n" : "") + g.text;
    const fin = it.secs ? end >= it.secs : false;
    await patchItem(it.id, { text, next_at: end, how: "spoken", tries: 0, error: "", ...(fin ? { status: "done" } : {}) });
    return "ok";
  }
  // TikTok / Instagram: the whole short video at once
  await patchJob(job.id, { note: clip(it.title || it.url, 200) });
  let b64: string | null = null, caption = "", title = it.title;
  const full = it.how === "full";   /* 23 Dec 2026: caption, said, on screen and shown (FULL above) */
  if (it.platform === "tiktok") { const v = await tiktok(it.url); b64 = v.b64; title = title || v.title; if (full) caption = v.desc || ""; }
  else { const v = await instagram(it.url); b64 = v.b64; caption = v.caption; title = title || v.title; }
  if (title && title !== it.title) await patchItem(it.id, { title });
  if (b64 === "big" && !(full && caption)) { await fail("The video is bigger than 18 MB, too big to send to the AI.", true); return "ok"; }
  if (!b64 || b64 === "big") {
    if (caption) { await patchItem(it.id, { status: "done", how: "caption", text: caption, error: (it.platform === "tiktok" ? "TikTok" : "Instagram") + " did not share the video, so this is the caption only, not the spoken words." }); return "ok"; }
    await fail((it.platform === "tiktok" ? "TikTok" : "Instagram") + " did not share this video (private, removed or blocked)."); return "ok";
  }
  const g = await gemini([{ inlineData: { mimeType: "video/mp4", data: b64 } }, { text: full ? SEE : SAY }], 8192, false, left());
  if (!g.ok) { if (g.kind === "quota") { await setWait(g); return "wait"; } await fail(g.msg, g.kind === "unreadable"); return "ok"; }
  if (full) { await patchItem(it.id, { status: "done", how: "spoken", text: fullText(caption, g.text), error: g.text || caption ? "" : "The AI wrote nothing down for this video." }); return "ok"; }
  await patchItem(it.id, { status: "done", how: "spoken", text: g.text || (caption ? "" : ""), error: g.text ? "" : "Nobody speaks in this video." });
  return "ok";
}
// FROMVIDEO START (19 Dec 2026, Emmanuel: "sometimes downloading transcript doesn't work, but downloading the video works. So I would
// like there to be, after I've downloaded the video, I transcribe the video ... So that Gemini then transcribes based on the video").
// An item whose `how` is "fetch" does not ask the AI to watch the link: this function asks the download function (supabase/functions/dl,
// the same asks as "Download any video") for the file, takes the sound (YouTube: the smallest sound track; TikTok and Instagram: the
// video file) through dl in its 8 MB pieces, and hands those bytes to the same speech call as every other transcript. The text lands in
// the same tx_items row, so it is filed under its creator like any other. Limit: the bytes travel inside the one AI request, so the
// file may be at most MAX_VIDEO (18 MB): about 45 minutes of YouTube sound at its small track, about 18 minutes at the usual one, a few
// minutes of TikTok or Instagram video. Longer ones are refused with that reason. Owner only, like the whole queue.
async function dlCall(payload: Record<string, unknown>) {
  return await fetch(SB + "/functions/v1/dl", { signal: AbortSignal.timeout(FILE_MS), method: "POST", headers: { "Content-Type": "application/json", apikey: ANON, Authorization: "Bearer " + SR }, body: JSON.stringify(payload) });
}
function b64(b: Uint8Array) { let s = ""; for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode(...b.subarray(i, i + 0x8000)); return btoa(s); }
async function fromVideo(it: any, job: any, fail: (msg: string, hard?: boolean) => Promise<void>): Promise<"ok" | "wait"> {
  await patchJob(job.id, { note: clip(it.title || it.url, 200) });
  let info: any = null;
  try {
    const r = await dlCall({ action: "info", u: it.url, q: "voice" }), j = await r.json().catch(() => ({}));
    if (!r.ok) { const m = clip(j?.error, 200); await fail(m && m !== "fail" && m !== "bad_link" && m !== "owner_only" ? m : "The video file could not be fetched.", r.status === 422); return "ok"; }
    info = j;
  } catch (_e) { await fail("The video file could not be fetched."); return "ok"; }
  const parts: { k: string; size: number; mime: string }[] = Array.isArray(info?.parts) ? info.parts : [];
  const p = parts.find((x) => x.k === "a") || parts.find((x) => x.k === "f");
  if (!p || !(p.size > 0)) { await fail("The site did not share a file with sound for this video.", true); return "ok"; }
  if (info.title && !it.title) { it.title = clip(info.title, 300); await patchItem(it.id, { title: it.title }); }
  if (p.size > MAX_VIDEO) { await fail("The sound of this video is " + Math.ceil(p.size / 1048576) + " MB. At most 18 MB can go to the AI at once (about 45 minutes of YouTube sound).", true); return "ok"; }
  const buf = new Uint8Array(p.size); let at = 0;
  try {
    while (at < p.size) {
      const r = await dlCall({ action: "get", u: it.url, q: "voice", k: p.k, from: at, to: p.size - 1 });
      if (!r.ok) throw new Error("piece " + r.status);
      const b = new Uint8Array(await r.arrayBuffer()); if (!b.length || at + b.length > p.size) throw new Error("short");
      buf.set(b, at); at += b.length;
    }
  } catch (_e) { await fail("The site stopped sending the video file."); return "ok"; }
  const data = b64(buf);
  let g = await gemini([{ inlineData: { mimeType: p.k === "a" ? "audio/mp4" : "video/mp4", data } }, { text: SAY }], 16384, false, left());
  /* a sound-only MP4 the AI does not take as audio is offered once more as an MP4 video file (same bytes) */
  if (!g.ok && g.kind === "unreadable" && p.k === "a") g = await gemini([{ inlineData: { mimeType: "video/mp4", data } }, { text: SAY }], 16384, false, left());
  if (!g.ok) { if (g.kind === "quota") { await setWait(g); return "wait"; } await fail(g.msg === "slow" ? "The AI took too long on this video." : g.msg, g.kind === "unreadable"); return "ok"; }
  await patchItem(it.id, { status: "done", how: "video", text: g.text, tries: 0, error: g.text ? "" : "Nobody speaks in this video." });
  return "ok";
}
// FROMVIDEO END
/* YouTube videos this owner already has written down (or waiting in another job), so a channel asked for again goes on to the next ones */
async function haveVids(owner: string, job: string) {
  const jobs: { id: string }[] = await db("tx_jobs?owner=eq." + owner + "&id=neq." + job + "&select=id");
  const set = new Set<string>();
  for (let i = 0; i < jobs.length; i += 100) {
    const ids = jobs.slice(i, i + 100).map((j) => j.id).join(",");
    for (let off = 0; ; off += 1000) {
      const rows: { vid: string }[] = await db("tx_items?job=in.(" + ids + ")&platform=eq.youtube&status=in.(done,pending)&select=vid&order=id.asc&limit=1000&offset=" + off);
      for (const r of rows) if (r.vid) set.add(r.vid);
      if (rows.length < 1000) break;
    }
  }
  return set;
}
async function list(job: any, t0: number) {
  let token = job.cursor || "", title = job.title, n: number = (await recount(job.id)).total;
  const want = job.want > 0 ? job.want : ALL, have = await haveVids(job.owner, job.id), sk = { n: Number(job.skipped) || 0 };
  if (!token) {
    let browseId = "";
    if (job.kind === "playlist") browseId = "VL" + (/list=([\w-]+)/.exec(job.source) || [])[1];
    else { const c = await ytChannel(job.source); if (!c.id) { await patchJob(job.id, { status: "done", note: "YouTube did not show this channel." }); return; } browseId = (job.what === "shorts" ? "VLUUSH" : "VLUULF") + c.id.slice(2); title = title || c.title; }   /* UULF = long videos only, UUSH = Shorts only */
    let j: any; try { j = await ytBrowse({ browseId }); } catch (_e) { await patchJob(job.id, { status: "done", note: job.kind === "playlist" ? "YouTube did not show this playlist." : job.what === "shorts" ? "This channel has no Shorts." : "This channel has no long videos." }); return; }
    if (job.kind === "playlist" && !title) title = clip(j?.header?.pageHeaderRenderer?.pageTitle || j?.metadata?.playlistMetadataRenderer?.title, 200);
    const v = ytVideos(j); n = await addItems(job.id, v.res, n, want, have, sk); token = v.token;
  }
  while (token && n < want && Date.now() - t0 < WALL - 30_000) {
    const v = ytVideos(await ytBrowse({ continuation: token })); const before = n; n = await addItems(job.id, v.res, n, want, have, sk);
    token = v.token; if (n === before && !v.res.length) break;
  }
  const more = !!token && n < want;
  await patchJob(job.id, { title: title || job.title, cursor: more ? token : null, total: n, skipped: sk.n, status: more ? "listing" : n ? "working" : "done", note: more ? n + " videos found so far" : n ? "" : sk.n ? "Every video here is already done." : "No videos found." });
}
async function addItems(job: string, all: { vid: string; title: string; secs: number | null }[], have: number, want: number, done: Set<string>, sk: { n: number }) {
  const vids: typeof all = [];
  for (const v of all) { if (have + vids.length >= want) break; if (done.has(v.vid)) sk.n++; else vids.push(v); }
  const rows = vids.map((v, i) => ({ job, pos: have + i + 1, platform: "youtube", vid: v.vid, url: "https://www.youtube.com/watch?v=" + v.vid, title: v.title, secs: v.secs }));
  if (rows.length) await db("tx_items?on_conflict=job,url", { method: "POST", body: rows, prefer: "resolution=ignore-duplicates,return=minimal" });
  return have + rows.length;
}
const tally = async (job: string) => { const c = await recount(job); await patchJob(job, { total: c.total, done: c.done, failed: c.failed }); };
let T0 = 0;
const left = () => Math.max(20_000, WALL - (Date.now() - T0));   /* the server stops a run after about 150 s */
async function tick() {
  const t0 = Date.now(); T0 = t0;
  const cfg = (await db("tx_cfg?id=eq.1&select=wait_until,busy_until"))?.[0];
  if (cfg?.wait_until && Date.parse(cfg.wait_until) > Date.now()) return;
  const got = await db("tx_cfg?id=eq.1&busy_until=lt." + encodeURIComponent(now()), { method: "PATCH", body: { busy_until: new Date(Date.now() + WALL + 15_000).toISOString(), wait_until: null, wait_kind: null } });
  if (!got || !got.length) return;   /* another run is working */
  try {
    while (Date.now() - t0 < BUDGET) {
      const job = (await db("tx_jobs?status=in.(listing,working)&order=created_at.asc,id.asc&limit=1"))?.[0]; if (!job) break;
      if (job.status === "listing") { await list(job, t0); continue; }
      const it = (await db("tx_items?job=eq." + job.id + "&status=eq.pending&order=tries.asc,pos.asc&limit=1"))?.[0];   /* one that failed waits behind the untried ones */
      if (!it) { const c = await recount(job.id); await patchJob(job.id, { status: "done", note: "", total: c.total, done: c.done, failed: c.failed }); continue; }
      if (it.tries >= MAX_TRIES) { await patchItem(it.id, { status: it.text ? "done" : "failed", how: it.text ? "partial" : it.how, error: it.error || "This video stopped the server " + MAX_TRIES + " times, so it was left out." }); await tally(job.id); continue; }
      it.tries++; await patchItem(it.id, { tries: it.tries });   /* counted first: a run that dies here has still used one try */
      let r: "ok" | "wait" = "ok";
      try { r = await step(it, job); }
      catch (e) {
        console.error("item", it.pos, e); const msg = clip("Saving this video did not work: " + String((e as Error)?.message || e), 300);
        await patchItem(it.id, it.tries >= MAX_TRIES ? { status: it.text ? "done" : "failed", how: it.text ? "partial" : it.how, error: msg } : { error: msg });
      }
      if (r === "wait") await patchItem(it.id, { tries: it.tries - 1 });   /* Google's limit is not the video's fault */
      await tally(job.id);
      if (r === "wait") return;
    }
  } finally {
    await db("tx_cfg?id=eq.1", { method: "PATCH", body: { busy_until: now() }, prefer: "return=minimal" }).catch(() => {});
  }
}
const later = (p: Promise<unknown>) => { const r = (globalThis as any).EdgeRuntime; const q = p.catch((e) => console.error("tick", e)); if (r && r.waitUntil) r.waitUntil(q); };

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: cors(req) });
  if (req.method !== "POST") return out(req, 405, { error: "method" });
  let body: any = {}; try { body = await req.json(); } catch (_e) { return out(req, 400, { error: "bad_request" }); }
  try {
    if (body.action === "tick") {
      const cfg = (await db("tx_cfg?id=eq.1&select=tick"))?.[0];
      if (!cfg || req.headers.get("x-tick") !== cfg.tick) return out(req, 403, { error: "no" });
      later(tick()); return out(req, 200, { ok: true });
    }
    const owner = await ownerId(req); if (!owner) return out(req, 403, { error: "owner_only" });
    if (body.action === "start") {
      const p = parse(clip(body.text, 60_000)), want = [50, 100, 200, 0].includes(Number(body.want)) ? Number(body.want) : 50, what = body.what === "shorts" ? "shorts" : "long", made: string[] = [];
      for (const l of p.lists.slice(0, 5)) {
        const r = await db("tx_jobs", { method: "POST", body: { owner, kind: l.kind, source: l.url, title: l.kind === "channel" && l.id.startsWith("@") ? decodeURIComponent(l.id) : "", want, what, status: "listing", note: "Finding the videos…" } });
        made.push(r[0].id);
      }
      const vids = p.videos.slice(0, 500);
      if (vids.length) {
        const pl = [...new Set(vids.map((v) => v.platform))];
        const r = await db("tx_jobs", { method: "POST", body: { owner, kind: "links", source: vids[0].url, title: vids.length === 1 ? "" : vids.length + " videos", want: vids.length, status: "working", total: vids.length, note: pl.join(", ") } });
        await db("tx_items", { method: "POST", body: vids.map((v, i) => ({ job: r[0].id, pos: i + 1, platform: v.platform, url: v.url, vid: v.vid, ...(body.how === "video" ? { how: "fetch" } : body.how === "full" ? { how: v.platform === "youtube" ? "" : "full" } : {}) })), prefer: "return=minimal" });   /* one insert: every row carries the same keys */
        made.push(r[0].id);
      }
      if (!made.length) return out(req, 400, { error: p.profiles.length ? "profile" : "bad_link", profiles: p.profiles });
      const cfg = (await db("tx_cfg?id=eq.1&select=tick"))?.[0];
      later(fetch(SB + "/functions/v1/tx", { method: "POST", headers: { "Content-Type": "application/json", "x-tick": cfg.tick, apikey: ANON, Authorization: "Bearer " + ANON }, body: '{"action":"tick"}' }));
      return out(req, 200, { ok: true, jobs: made, profiles: p.profiles, how: body.how === "video" ? "video" : body.how === "full" ? "full" : "" });
    }
    if (body.action === "list") {
      const jobs = await db("tx_jobs?owner=eq." + owner + "&order=created_at.desc&limit=40&select=id,kind,source,title,want,status,total,done,failed,skipped,what,note,created_at,updated_at");
      const cfg = (await db("tx_cfg?id=eq.1&select=wait_until,wait_kind,busy_until"))?.[0] || {};
      const ids = jobs.filter((j: any) => j.failed > 0).map((j: any) => j.id);
      const failed = ids.length ? await db("tx_items?job=in.(" + ids.join(",") + ")&status=eq.failed&select=job,title,url,error,how&order=pos.asc&limit=300") : [];
      const firstTitle = await Promise.all(jobs.filter((j: any) => j.kind === "links" && !j.title).map(async (j: any) => [j.id, ((await db("tx_items?job=eq." + j.id + "&select=title&limit=1"))?.[0]?.title) || ""]));
      const ft = Object.fromEntries(firstTitle);
      const wait = cfg.wait_until && Date.parse(cfg.wait_until) > Date.now() ? { until: cfg.wait_until, kind: cfg.wait_kind } : null;
      return out(req, 200, { ok: true, now: now(), wait, running: !!cfg.busy_until && Date.parse(cfg.busy_until) > Date.now(), jobs: jobs.map((j: any) => ({ ...j, title: j.title || ft[j.id] || "", failedItems: failed.filter((f: any) => f.job === j.id).slice(0, 50) })) });
    }
    const id = clip(body.id, 40); if (!/^[0-9a-f-]{36}$/.test(id)) return out(req, 400, { error: "bad_request" });
    const job = (await db("tx_jobs?id=eq." + id + "&owner=eq." + owner + "&select=*"))?.[0]; if (!job) return out(req, 404, { error: "not_found" });
    if (body.action === "text") {
      const items = await db("tx_items?job=eq." + id + "&status=eq.done&order=pos.asc&select=pos,platform,url,title,secs,how,text,error");
      return out(req, 200, { ok: true, job: { title: job.title, source: job.source, kind: job.kind, total: job.total, done: job.done, failed: job.failed, status: job.status }, items });
    }
    if (body.action === "items") {   /* 23 Dec 2026: every video of a job and how it stands (no text) */
      const items = await db("tx_items?job=eq." + id + "&order=pos.asc&limit=1000&select=pos,platform,url,title,status,how,tries,error,updated_at");
      const cfg = (await db("tx_cfg?id=eq.1&select=wait_until,wait_kind,busy_until"))?.[0] || {}, busy = !!cfg.busy_until && Date.parse(cfg.busy_until) > Date.now();
      const cur = busy ? items.filter((x: any) => x.status === "pending" && x.tries > 0).sort((a: any, b: any) => Date.parse(b.updated_at) - Date.parse(a.updated_at))[0] : null;
      return out(req, 200, { ok: true, status: job.status, now: cur ? cur.pos : 0, items: items.map(({ updated_at: _u, ...x }: any) => x) });
    }
    if (body.action === "skip" || (body.action === "retry" && body.url)) {   /* 23 Dec 2026: one video: leave it out, or try it (again) now */
      const at = "tx_items?job=eq." + id + "&url=eq." + encodeURIComponent(clip(body.url, 600)), skip = body.action === "skip";
      const it = (await db(at + "&select=id,status,how&limit=1"))?.[0]; if (!it) return out(req, 404, { error: "not_found" });
      if (it.status === "done" && (skip || it.how !== "caption")) return out(req, 409, { error: "done" });
      await patchItem(it.id, skip ? { status: "failed", error: "skipped" } : { status: "pending", tries: 0, error: "", next_at: 0, text: "", ...(it.how === "caption" ? { how: "full" } : {}) });
      await tally(id);
      if (!skip) {
        await patchJob(id, { status: job.cursor ? "listing" : "working", note: "" });
        const cfg = (await db("tx_cfg?id=eq.1&select=tick"))?.[0];
        later(fetch(SB + "/functions/v1/tx", { method: "POST", headers: { "Content-Type": "application/json", "x-tick": cfg.tick, apikey: ANON, Authorization: "Bearer " + ANON }, body: '{"action":"tick"}' }));
      }
      return out(req, 200, { ok: true });
    }
    if (body.action === "retry") {
      await db("tx_items?job=eq." + id + "&status=eq.failed", { method: "PATCH", body: { status: "pending", tries: 0, error: "", updated_at: now() }, prefer: "return=minimal" });
      await patchJob(id, { status: job.cursor ? "listing" : "working", note: "" });
      const cfg = (await db("tx_cfg?id=eq.1&select=tick"))?.[0];
      later(fetch(SB + "/functions/v1/tx", { method: "POST", headers: { "Content-Type": "application/json", "x-tick": cfg.tick, apikey: ANON, Authorization: "Bearer " + ANON }, body: '{"action":"tick"}' }));
      return out(req, 200, { ok: true });
    }
    if (body.action === "fromvideo") {   /* 19 Dec 2026 (FROMVIDEO above): the failed videos of this job, or the one with this url (also when only its caption came back) */
      const url = clip(body.url, 600), set = { status: "pending", tries: 0, error: "", how: "fetch", text: "", next_at: 0, updated_at: now() };
      const rows = await db("tx_items?job=eq." + id + (url ? "&url=eq." + encodeURIComponent(url) + "&or=(status.eq.failed,how.eq.caption)" : "&status=eq.failed"), { method: "PATCH", body: set });
      if (!rows || !rows.length) return out(req, 404, { error: "not_found" });
      await patchJob(id, { status: job.cursor ? "listing" : "working", note: "" });
      const cfg = (await db("tx_cfg?id=eq.1&select=tick"))?.[0];
      later(fetch(SB + "/functions/v1/tx", { method: "POST", headers: { "Content-Type": "application/json", "x-tick": cfg.tick, apikey: ANON, Authorization: "Bearer " + ANON }, body: '{"action":"tick"}' }));
      return out(req, 200, { ok: true, n: rows.length });
    }
    if (body.action === "stop") { await patchJob(id, { status: "stopped", note: "" }); return out(req, 200, { ok: true }); }
    if (body.action === "remove") { await db("tx_jobs?id=eq." + id, { method: "DELETE", prefer: "return=minimal" }); return out(req, 200, { ok: true }); }
    return out(req, 400, { error: "bad_action" });
  } catch (e) {
    console.error(e); return out(req, 500, { error: "failed" });
  }
});
