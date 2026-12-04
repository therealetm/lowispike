// temporary probe (4 Dec 2026): can this server reach YouTube captions and channel lists? Guarded by a random key; deleted after.
const KEY = "cdff4469c25385fa67a211df0bdd584d";
const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36";
Deno.serve(async (req) => {
  if (req.headers.get("x-k") !== KEY) return new Response("no", { status: 403 });
  const vid = new URL(req.url).searchParams.get("v") || "0PFOp-3L1mE";

  if (new URL(req.url).searchParams.get("g")) {
    const key = Deno.env.get("GEMINI_API_KEY") || ""; const g: Record<string, unknown> = { haveKey: !!key };
    for (const model of ["gemini-3.5-flash-lite", "gemini-3.1-flash-lite", "gemini-2.5-flash-lite", "gemini-2.5-flash"]) {
      const t0 = Date.now();
      const r = await fetch("https://generativelanguage.googleapis.com/v1beta/models/" + model + ":generateContent", { method: "POST", headers: { "Content-Type": "application/json", "x-goog-api-key": key },
        body: JSON.stringify({ contents: [{ role: "user", parts: [{ fileData: { fileUri: "https://www.youtube.com/watch?v=" + vid }, videoMetadata: { startOffset: (new URL(req.url).searchParams.get("s") || "0") + "s", endOffset: (new URL(req.url).searchParams.get("e") || "600") + "s" } }, { text: "Write down every spoken word of this video exactly, in its own language, as plain sentences. No summary, no comments." }] }], generationConfig: { temperature: 0, maxOutputTokens: 8192, mediaResolution: "MEDIA_RESOLUTION_LOW" } }) });
      const txt = await r.text(); let j: any = {}; try { j = JSON.parse(txt); } catch (_e) { /* */ }
      g[model] = { status: r.status, ms: Date.now() - t0, usage: j.usageMetadata, finish: j?.candidates?.[0]?.finishReason, head: (j?.candidates?.[0]?.content?.parts?.[0]?.text || txt).slice(0, 400) };
      if (r.ok) break;
    }
    return new Response(JSON.stringify(g), { headers: { "Content-Type": "application/json" } });
  }
  if (new URL(req.url).searchParams.get("n")) {
    const r = await fetch("https://www.youtube.com/youtubei/v1/next?prettyPrint=false", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ context: { client: { clientName: "WEB", clientVersion: "2.20241126.01.00", hl: "en" } }, videoId: vid }) });
    const t = await r.text();
    return new Response(JSON.stringify({ st: r.status, n: t.length, title: (/"title":\{"runs":\[\{"text":"([^"]+)"/.exec(t) || [])[1], len: (/"lengthSeconds":"(\d+)"/.exec(t) || [])[1], approx: (/"approxDurationMs":"(\d+)"/.exec(t) || [])[1], dur: [...t.matchAll(/"(?:lengthText|durationText)[^}]{0,200}?"simpleText":"([\d:]+)"/g)].slice(0, 2).map((m) => m[1]), ms: (/"videoDurationMs":"?(\d+)/.exec(t) || [])[1] }), { headers: { "Content-Type": "application/json" } });
  }
  const out: Record<string, unknown> = {};
  try {
    const h = await (await fetch("https://www.youtube.com/watch?v=" + vid + "&hl=en", { headers: { "User-Agent": UA, "Accept-Language": "en" } })).text();
    out.html = h.length; out.consent = h.includes('action="https://consent.youtube.com/s"');
    out.status = (/"playabilityStatus":\{"status":"(\w+)"/.exec(h) || [])[1]; out.len = (/"lengthSeconds":"(\d+)"/.exec(h) || [])[1];
    out.htmlHead = h.slice(0, 300); const key = "AIzaSyAO_FJ2SlqU8Q4STEHLGCilw_Y9_11qcW8" || (/"INNERTUBE_API_KEY":\s*"([a-zA-Z0-9_-]+)"/.exec(h) || [])[1]; out.key = !!key;
    if (key) {
      const p = await (await fetch("https://www.youtube.com/youtubei/v1/player?key=" + key, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ context: { client: { clientName: "ANDROID", clientVersion: "20.10.38" } }, videoId: vid }) })).json();
      out.pstatus = p?.playabilityStatus?.status; out.preason = p?.playabilityStatus?.reason;
      const tr = p?.captions?.playerCaptionsTracklistRenderer?.captionTracks || []; out.tracks = tr.length;
      if (tr.length) { const x = await (await fetch(String(tr[0].baseUrl).replace("&fmt=srv3", ""))).text(); out.caplen = x.length; out.capHead = x.slice(0, 160); }
    }
  } catch (e) { out.err1 = String(e); }
  try {
    const b = await (await fetch("https://www.youtube.com/youtubei/v1/browse?prettyPrint=false", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ context: { client: { clientName: "WEB", clientVersion: "2.20241126.01.00", hl: "en" } }, browseId: "VLUUBJycsmduvYEL83R_U4JriQ" }) })).text();
    out.browse = (b.match(/"lockupViewModel"/g) || []).length;
    const ch = await (await fetch("https://www.youtube.com/@mkbhd", { headers: { "User-Agent": UA, "Accept-Language": "en" } })).text();
    out.chId = (/"externalId":"(UC[\w-]{22})"/.exec(ch) || [])[1];
    const rss = await (await fetch("https://www.youtube.com/feeds/videos.xml?channel_id=UCBJycsmduvYEL83R_U4JriQ")).text(); out.rss = (rss.match(/<entry>/g) || []).length;
    const oe = await fetch("https://www.youtube.com/oembed?format=json&url=https://www.youtube.com/watch?v=" + vid); out.oembed = oe.status;
  } catch (e) { out.err2 = String(e); }
  return new Response(JSON.stringify(out), { headers: { "Content-Type": "application/json" } });
});
