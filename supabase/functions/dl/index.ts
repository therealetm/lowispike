// LOWiSPIKE Studio · save a video from a link (11 Dec 2026, Emmanuel: "I need there to be able to download YouTube videos and Instagram
// videos and TikTok videos, by simply sending in a link ... go on GitHub to find it").
// What the popular tools do (yt-dlp, Unlicense; cobalt, AGPL, read for the approach only, no code copied): ask each site the way its own
// app or web page asks, take the video file's address from the answer, and fetch the bytes with the same headers. A Supabase function
// cannot run yt-dlp (no Python, no ffmpeg), so this does the same three asks in TypeScript:
//   YouTube: the player API as the YouTube iPhone app (client IOS) -> separate picture (H.264 MP4) and sound (AAC M4A) files; the app
//            joins them on the phone (studio/mp4-mux-core.js), so nothing is re-encoded here.
//   TikTok:  the video page's own data (__UNIVERSAL_DATA_FOR_REHYDRATION__) -> video.playAddr (the file without the watermark), with the
//            page's cookies.
//   Instagram: the logged-out post query the instagram.com web page uses (as yt-dlp does) -> video_versions; else the embed page.
// The file addresses only work from the address that asked (and need the site's headers), so the bytes come through this function in
// pieces of at most 8 MB (action "get"); every piece asks the site again when the cached answer is old or refused.
// Owner only (is_app_owner), like the transcript queue (tx). The service-role key is accepted too, for the deploy's own check.
const SB = Deno.env.get("SUPABASE_URL")!, SR = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, ANON = Deno.env.get("SUPABASE_ANON_KEY")!;
const ORIGINS = [/^https:\/\/therealetm\.github\.io$/, /^https:\/\/(www\.)?lowispike\.com$/, /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/, /^capacitor:\/\/localhost$/];
const UA = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Safari/605.1.15";
const YT_IOS = { clientName: "IOS", clientVersion: "20.10.4", deviceMake: "Apple", deviceModel: "iPhone16,2", osName: "iPhone", osVersion: "18.3.2.22D82", hl: "en" };
const YT_IOS_UA = "com.google.ios.youtube/20.10.4 (iPhone16,2; U; CPU iOS 18_3_2 like Mac OS X;)";
const YT_AND = { clientName: "ANDROID", clientVersion: "20.10.38", androidSdkVersion: 34, osName: "Android", osVersion: "14", hl: "en" };
const YT_AND_UA = "com.google.android.youtube/20.10.38 (Linux; U; Android 14) gzip";
// 12 Dec 2026: the client yt-dlp keeps as a fallback without a PO token (Quest headset app)
const YT_VR = { clientName: "ANDROID_VR", clientVersion: "1.62.27", deviceMake: "Oculus", deviceModel: "Quest 3", androidSdkVersion: 32, osName: "Android", osVersion: "12L", hl: "en" };
const YT_VR_UA = "com.google.android.apps.youtube.vr.oculus/1.62.27 (Linux; U; Android 12L; eureka-user Build/SQ3A.220605.009.A1) gzip";
const PIECE = 8 * 1024 * 1024;

function cors(req: Request): Record<string, string> {
  const o = req.headers.get("origin") || "";
  return { "Access-Control-Allow-Origin": ORIGINS.some((r) => r.test(o)) ? o : "https://lowispike.com", "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type", "Access-Control-Allow-Methods": "POST, OPTIONS", "Access-Control-Expose-Headers": "x-total, content-range", Vary: "Origin" };
}
const out = (req: Request, status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { ...cors(req), "Content-Type": "application/json" } });
const clip = (s: unknown, n: number) => String(s == null ? "" : s).replace(/\u0000/g, "").trim().slice(0, n);

async function allowed(req: Request): Promise<boolean> {
  const auth = req.headers.get("authorization") || ""; if (!/^Bearer\s+\S+/.test(auth)) return false;
  if (SR && auth === "Bearer " + SR) return true;
  try {
    const r = await fetch(SB + "/rest/v1/rpc/is_app_owner", { method: "POST", headers: { apikey: ANON, Authorization: auth, "Content-Type": "application/json" }, body: "{}" });
    return r.ok && (await r.json()) === true;
  } catch (_e) { return false; }
}

type Part = { k: "v" | "a" | "f"; url: string; headers: Record<string, string>; size: number; mime: string };
type Got = { platform: string; title: string; thumb: string; secs: number; heights: number[]; parts: Part[] };
class Say extends Error {}   // a reason the owner should read (private, removed, blocked ...)

function which(link: string): { platform: string; id: string; url: string } {
  let u: URL; try { u = new URL(/^https?:/i.test(link) ? link : "https://" + link); } catch (_e) { throw new Say("bad_link"); }
  const h = u.hostname.replace(/^(www|m|music)\./, ""), p = u.pathname; let m: RegExpExecArray | null;
  if (h === "youtu.be" && (m = /^\/([\w-]{11})/.exec(p))) return { platform: "youtube", id: m[1], url: u.href };
  if (/(^|\.)youtube\.com$/.test(h)) { const id = u.searchParams.get("v") || ((m = /^\/(?:shorts|live|embed|v)\/([\w-]{11})/.exec(p)) ? m[1] : ""); if (/^[\w-]{11}$/.test(id)) return { platform: "youtube", id, url: u.href }; }
  if (/(^|\.)tiktok\.com$/.test(h)) return { platform: "tiktok", id: p, url: u.href };
  if (/(^|\.)instagram\.com$/.test(h) && (m = /^\/(?:[\w.]+\/)?(?:reel|reels|p|tv)\/([\w-]+)/.exec(p))) return { platform: "instagram", id: m[1], url: u.href };
  throw new Say("bad_link");
}

function safeFile(url: string): string {   // 12 Dec 2026: the file address a site hands back must be https on a public host name
  let u: URL; try { u = new URL(url); } catch (_e) { throw new Say("The site sent a broken file address"); }
  if (u.protocol !== "https:" || /^(localhost|.*\.local|.*\.internal|\d+\.\d+\.\d+\.\d+|\[.*\])$/i.test(u.hostname)) throw new Say("The site sent a file address this app does not open");
  return u.href;
}
async function sizeOf(url: string, headers: Record<string, string>): Promise<number> {
  safeFile(url);
  const r = await fetch(url, { headers: { ...headers, Range: "bytes=0-0" } }); try { await r.body?.cancel(); } catch (_e) { /* */ }
  if (r.status === 206) { const t = /\/(\d+)$/.exec(r.headers.get("content-range") || ""); if (t) return Number(t[1]); }
  if (r.ok) return Number(r.headers.get("content-length") || 0);
  throw new Error("file " + r.status);
}

// ---- YouTube ----
async function youtube(id: string, q: string): Promise<Got> {
  let j: any = null, ua = YT_IOS_UA, why = "";
  for (const [client, cua, num] of [[YT_IOS, YT_IOS_UA, "5"], [YT_AND, YT_AND_UA, "3"], [YT_VR, YT_VR_UA, "28"]] as const) {
    const r = await fetch("https://www.youtube.com/youtubei/v1/player?prettyPrint=false", { method: "POST", headers: { "Content-Type": "application/json", "User-Agent": cua, "X-YouTube-Client-Name": num, "X-YouTube-Client-Version": client.clientVersion }, body: JSON.stringify({ context: { client }, videoId: id, contentCheckOk: true, racyCheckOk: true }) });
    if (!r.ok) { why = r.status === 403 || r.status === 429 ? "YouTube is blocking the app's server right now (" + r.status + "). Try again later." : "YouTube answered " + r.status; continue; }
    const x = await r.json(), st = x?.playabilityStatus?.status;
    if (st === "OK" && x?.streamingData?.adaptiveFormats?.length) { j = x; ua = cua; break; }
    why = clip(x?.playabilityStatus?.reason || st || "no video files", 200);
  }
  if (!j) throw new Say(/^YouTube/.test(why) ? why : "YouTube: " + why);
  const f: any[] = j.streamingData.adaptiveFormats.filter((x: any) => typeof x.url === "string");
  const vids = f.filter((x) => /^video\/mp4/.test(x.mimeType) && /avc1/.test(x.mimeType)).sort((a, b) => (b.height || 0) - (a.height || 0) || (b.bitrate || 0) - (a.bitrate || 0));
  const auds = f.filter((x) => /^audio\/mp4/.test(x.mimeType) && !x.isDrc && (!x.audioTrack || x.audioTrack.audioIsDefault !== false)).sort((a, b) => (a.itag === 140 ? -1 : 0) - (b.itag === 140 ? -1 : 0) || (b.bitrate || 0) - (a.bitrate || 0));
  if (!auds.length && !vids.length) throw new Say("YouTube: no MP4 files for this video");
  const heights = [...new Set(vids.map((x) => x.height as number))];
  const cap = q === "1080" ? 1080 : 720, v = vids.find((x) => x.height <= cap) || vids[vids.length - 1];
  // 19 Dec 2026 (q "voice": the transcript queue writes the words down from the sound itself, tx FROMVIDEO): the smallest sound track, no picture
  const a = q === "voice" ? auds.slice().sort((x, y) => (Number(x.contentLength) || x.bitrate || 0) - (Number(y.contentLength) || y.bitrate || 0))[0] : auds[0];
  const hd = { "User-Agent": ua }, parts: Part[] = [];
  if (q !== "audio" && q !== "voice" && v) parts.push({ k: "v", url: v.url, headers: hd, size: Number(v.contentLength) || 0, mime: "video/mp4" });
  if (a) parts.push({ k: "a", url: a.url, headers: hd, size: Number(a.contentLength) || 0, mime: "audio/mp4" });
  for (const p of parts) if (!p.size) p.size = await sizeOf(p.url, p.headers);
  const d = j.videoDetails || {}, th = d.thumbnail?.thumbnails || [];
  return { platform: "youtube", title: clip(d.title, 200) + (d.author ? " · " + clip(d.author, 80) : ""), thumb: th.length ? th[th.length - 1].url : "", secs: Number(d.lengthSeconds) || 0, heights, parts };
}

// ---- TikTok ----
// The headers yt-dlp sends (11 Dec 2026: with a Safari UA, TikTok's file server soon answers with a 20-byte "BBBB" stub instead of the video).
const TT_H = { "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/147.0.0.0 Safari/537.36", Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8", "Accept-Language": "en-us,en;q=0.5", "Sec-Fetch-Mode": "navigate" };
async function tiktok(link: string): Promise<Got> {
  const r = await fetch(link, { headers: TT_H, redirect: "follow" });
  if (!r.ok) throw new Say("TikTok answered " + r.status);
  if (!/(^|\.)tiktok\.com$/.test(new URL(r.url || link).hostname)) throw new Say("bad_link");
  const ck = new Map<string, string>(); jar(r, ck); const cookies = cookieStr(ck);
  const h = await r.text(), m = /<script id="__UNIVERSAL_DATA_FOR_REHYDRATION__"[^>]*>([\s\S]*?)<\/script>/.exec(h);
  const it = m ? JSON.parse(m[1])?.__DEFAULT_SCOPE__?.["webapp.video-detail"]?.itemInfo?.itemStruct : null;
  if (!it) throw new Say("TikTok did not share this video (private, removed, or TikTok blocked the server)");
  const src = it?.video?.playAddr || it?.video?.downloadAddr || "";
  if (!/^https:\/\//.test(src)) throw new Say(it?.imagePost ? "This TikTok is a photo post, not a video" : "TikTok did not share the video file");
  const headers: Record<string, string> = { ...TT_H, Referer: r.url || link, "Accept-Encoding": "identity", ...(cookies ? { Cookie: cookies } : {}) };
  const size = await sizeOf(src, headers);
  if (size < 1000) throw new Say("TikTok sent an empty file instead of the video (TikTok is blocking the server for now). Try again later.");
  return { platform: "tiktok", title: clip((it?.author?.uniqueId ? "@" + it.author.uniqueId + " " : "") + (it?.desc || ""), 200), thumb: it?.video?.cover || "", secs: Number(it?.video?.duration) || 0, heights: [Number(it?.video?.height) || 0], parts: [{ k: "f", url: src, headers, size, mime: "video/mp4" }] };
}

// ---- Instagram ----
const IGC = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";
function igPk(code: string) { let n = 0n; for (const ch of code.length > 28 ? code.slice(0, -28) : code) n = n * 64n + BigInt(IGC.indexOf(ch)); return n.toString(); }
function jar(r: Response, into: Map<string, string>) {
  const all = (r.headers as any).getSetCookie ? (r.headers as any).getSetCookie() as string[] : (r.headers.get("set-cookie") || "").split(/,(?=\s*[A-Za-z0-9_-]+=)/);
  for (const c of all) { const kv = c.split(";")[0].trim(), i = kv.indexOf("="); if (i > 0) into.set(kv.slice(0, i), kv.slice(i + 1)); }
}
const cookieStr = (m: Map<string, string>) => [...m].map(([k, v]) => k + "=" + v).join("; ");
async function instagram(code: string): Promise<Got> {
  const ck = new Map<string, string>(); let media: any = null, why = "";
  try {
    const r0 = await fetch("https://www.instagram.com/", { headers: { "User-Agent": UA, "Accept-Language": "en" } }); jar(r0, ck);
    const h0 = await r0.text(), lsd = (/"LSD",\[\],\{"token":"([^"]+)"/.exec(h0) || [])[1] || "";
    const body = new URLSearchParams({ lsd, fb_api_caller_class: "RelayModern", fb_api_req_friendly_name: "PolarisLoggedOutDesktopWWWPostRootContentQuery", server_timestamps: "true", variables: JSON.stringify({ media_id: igPk(code) }), doc_id: "27130156389949648" });
    const r = await fetch("https://www.instagram.com/api/graphql", { method: "POST", headers: { "User-Agent": UA, "Content-Type": "application/x-www-form-urlencoded", "X-IG-App-ID": "936619743392459", "X-ASBD-ID": "359341", "X-IG-WWW-Claim": "0", Origin: "https://www.instagram.com", Accept: "*/*", "X-FB-Friendly-Name": "PolarisLoggedOutDesktopWWWPostRootContentQuery", "X-FB-LSD": lsd, "X-Requested-With": "XMLHttpRequest", Referer: "https://www.instagram.com/reel/" + code + "/", ...(ck.get("csrftoken") ? { "X-CSRFToken": ck.get("csrftoken")! } : {}), Cookie: cookieStr(ck) }, body });
    if (r.ok) { const j = await r.json().catch(() => null); media = j?.data?.xig_polaris_media?.if_not_gated_logged_out || null; } else why = "Instagram answered " + r.status;
  } catch (e) { why = String((e as Error).message || e); }
  let src = "", title = "", thumb = "", secs = 0, height = 0;
  if (media && !media.video_versions?.length && Array.isArray(media.carousel_media)) {   // 12 Dec 2026: a post with several items: its first video
    const v = media.carousel_media.find((x: any) => x?.video_versions?.length); if (v) media = { ...v, user: media.user, caption: media.caption };
  }
  if (media) {
    const vv = (media.video_versions || []).filter((x: any) => typeof x?.url === "string");
    src = vv.length ? vv[0].url : ""; height = Number(vv[0]?.height || media.original_height) || 0;
    title = clip((media.user?.username ? "@" + media.user.username + " " : "") + (media.caption?.text || ""), 200); thumb = media.image_versions2?.candidates?.[0]?.url || ""; secs = Number(media.video_duration) || 0;
    if (!src && !vv.length && media.media_type !== 2) throw new Say("This Instagram post is not a video");
  }
  if (!src) {   // the embed page, the way the transcript tool reads it
    const h = await (await fetch("https://www.instagram.com/p/" + code + "/embed/captioned/", { headers: { "User-Agent": UA, "Accept-Language": "en" } })).text();
    const vu = /"video_url\\?":\\?"([^"\\]+(?:\\.[^"\\]*)*)/.exec(h);
    if (vu) src = vu[1].replace(/\\u0026/g, "&").replace(/\\\//g, "/").replace(/&amp;/g, "&").replace(/\\/g, "");
    if (!title) title = clip(((/class="UsernameText">([^<]+)</.exec(h) || [])[1] || ""), 80);
  }
  if (!src) throw new Say("Instagram did not share this video (private, age-limited, or Instagram blocked the server)" + (why ? ": " + why : ""));
  const headers = { "User-Agent": UA, Referer: "https://www.instagram.com/" };
  return { platform: "instagram", title, thumb, secs, heights: [height], parts: [{ k: "f", url: src, headers, size: await sizeOf(src, headers), mime: "video/mp4" }] };
}

const CACHE = new Map<string, { at: number; got: Got }>();
async function resolve(link: string, q: string, fresh = false): Promise<Got> {
  const w = which(link), key = w.platform + "|" + w.id + "|" + q, c = CACHE.get(key);
  if (!fresh && c && Date.now() - c.at < 4 * 60_000) return c.got;
  const got = w.platform === "youtube" ? await youtube(w.id, q) : w.platform === "tiktok" ? await tiktok(w.url) : await instagram(w.id);
  CACHE.set(key, { at: Date.now(), got }); if (CACHE.size > 50) CACHE.delete(CACHE.keys().next().value!);
  return got;
}
const pub = (g: Got) => ({ platform: g.platform, title: g.title, thumb: g.thumb, secs: g.secs, heights: g.heights, parts: g.parts.map((p) => ({ k: p.k, size: p.size, mime: p.mime })) });

async function piece(link: string, q: string, k: string, from: number, to: number): Promise<Response | null> {
  for (const fresh of [false, true]) {
    const g = await resolve(link, q, fresh), p = g.parts.find((x) => x.k === k); if (!p) return null;
    const end = Math.min(to, from + PIECE - 1, p.size - 1);
    const r = await fetch(p.url, { headers: { ...p.headers, Range: "bytes=" + from + "-" + end } });
    if (r.status === 206 || (r.ok && from === 0)) return r;
    try { await r.body?.cancel(); } catch (_e) { /* */ }
  }
  return null;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors(req) });
  if (req.method !== "POST") return out(req, 405, { error: "post_only" });
  let b: any = {}; try { b = await req.clone().json(); } catch (_e) { b = {}; }
  // 12 Dec 2026: the deploy's own check uses a one-off secret (DL_PROBE, set fresh by tx-deploy.sh) and may only "probe" (sizes, no files)
  const PROBE = Deno.env.get("DL_PROBE") || "", isProbe = !!PROBE && PROBE.length >= 24 && req.headers.get("x-probe") === PROBE && b.action === "probe";
  if (!isProbe && !(await allowed(req))) return out(req, 403, { error: "owner_only" });
  if (!b || typeof b !== "object" || !b.action) return out(req, 400, { error: "bad_json" });
  const link = clip(b.u, 2000), q = b.q === "1080" || b.q === "audio" || b.q === "voice" ? b.q : "720";
  try {
    if (b.action === "info") return out(req, 200, pub(await resolve(link, q, true)));
    if (b.action === "get") {
      const from = Math.max(0, Math.floor(Number(b.from) || 0)), to = Math.floor(Number(b.to));
      const r = await piece(link, q, String(b.k || ""), from, isFinite(to) ? to : from + PIECE - 1);
      if (!r) return out(req, 502, { error: "The site stopped sending the file. Try again." });
      return new Response(r.body, { status: 200, headers: { ...cors(req), "Content-Type": "application/octet-stream", "Cache-Control": "no-store", "x-total": r.headers.get("content-range") || "" } });
    }
    if (b.action === "probe") {   // the deploy's own check: can this server reach each site? (no personal data)
      const g = await resolve(link, q, true), res: unknown[] = [];
      for (const p of g.parts) { const r = await fetch(p.url, { headers: { ...p.headers, Range: "bytes=0-65535" } }); const n = (await r.arrayBuffer()).byteLength; res.push({ k: p.k, status: r.status, got: n, size: p.size }); }
      return out(req, 200, { platform: g.platform, heights: g.heights, secs: g.secs, parts: res });
    }
    return out(req, 400, { error: "bad_action" });
  } catch (e) {
    if (e instanceof Say) return out(req, 422, { error: e.message });
    return out(req, 502, { error: "fail", detail: clip((e as Error).message, 200) });
  }
});
