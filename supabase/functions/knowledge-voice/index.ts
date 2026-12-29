// @ts-nocheck
// LOWiSPIKE · knowledge-voice: Misty's voice in "Talk to Misty about content" (5 Dec 2026).
// Emmanuel: "It would be great to be able to talk on the phone with it, with the AI, just like ChatGPT or Gemini, and also have a
// read... I can click on speak and then it speaks the text. Or even better, it sends me voice notes like you do."
// Speak (read aloud) runs on the phone's own voice (free, no server). This function does the two parts that need Google's AI:
//   POST {action:"note", text, lang}      member: an answer as a voice note, a WAV file in Google's natural voice (Gemini TTS)
//   POST {action:"hear", audio, mime, lang} member: what you said in a call, as text (iPhone home-screen apps have no speech
//                                          recognition, WebKit bug 225298, so the call records a short clip and Gemini writes it down)
//   POST {action:"selftest"} + x-tick     the deploy check: model names, sizes and lengths only
// Free only: the app's existing Gemini key, no paid service, no fallback. Members other than the owner are counted in
// public.ai_usage (voice notes 15 a day, call turns 120 a day); the owner is counted, never stopped. Same members rule as knowledge.
const SB = Deno.env.get("SUPABASE_URL")!, SR = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, ANON = Deno.env.get("SUPABASE_ANON_KEY")!;
const MODELS = (Deno.env.get("GEMINI_MODEL") || "gemini-3.5-flash-lite,gemini-3.1-flash-lite,gemini-2.5-flash-lite").split(",").map((s) => s.trim()).filter(Boolean);
const TTS_PREF = (Deno.env.get("GEMINI_TTS_MODEL") || "").split(",").map((s) => s.trim()).filter(Boolean);
const ORIGINS = [/^https:\/\/therealetm\.github\.io$/, /^https:\/\/(www\.)?lowispike\.com$/, /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/, /^capacitor:\/\/localhost$/];
/* 29 Dec 2026 (DECISIONS.md "Food video: one tap, made on the phone"): the voice of a food video is for everyone who is signed in, not
   only members: at most PLATE_DAY a day each and PLATE_ALL a day for the whole app, short texts only, and FOOD_VOICE_OFF=1 stops it. */
const PLATE_DAY = 4, PLATE_ALL = 300, PLATE_MAX = 700;
const NOTE_DAY = 15, HEAR_DAY = 120, MAX_AUDIO = 6 * 1024 * 1024, MAX_NOTE = 5000;

function cors(req) {
  const o = req.headers.get("origin") || "";
  return { "Access-Control-Allow-Origin": ORIGINS.some((r) => r.test(o)) ? o : "https://therealetm.github.io", "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type", "Access-Control-Allow-Methods": "POST, OPTIONS", Vary: "Origin" };
}
const out = (req, status, body) => new Response(JSON.stringify(body), { status, headers: { ...cors(req), "Content-Type": "application/json" } });
const clip = (s, n) => String(s == null ? "" : s).replace(/\u0000/g, "").trim().slice(0, n);
const KEY = () => Deno.env.get("GEMINI_API_KEY") || "";

async function rpcAs(auth, fn) {
  try { const r = await fetch(SB + "/rest/v1/rpc/" + fn, { method: "POST", headers: { apikey: ANON, Authorization: auth, "Content-Type": "application/json" }, body: "{}" }); return r.ok && (await r.json()) === true; } catch (_e) { return false; }
}
async function who(req) {
  const auth = req.headers.get("authorization") || ""; if (!/^Bearer\s+\S+/.test(auth)) return { level: "out", uid: "" };
  let uid = "";
  try { const u = await fetch(SB + "/auth/v1/user", { headers: { apikey: ANON, Authorization: auth } }); if (u.ok) { const j = await u.json(); uid = typeof j?.id === "string" ? j.id : ""; } } catch (_e) { /* signed out */ }
  if (!uid) return { level: "out", uid: "" };
  if (await rpcAs(auth, "is_app_owner")) return { level: "owner", uid };
  return { level: (await rpcAs(auth, "is_studio_member")) ? "member" : "none", uid };
}
async function take(subject, feature, max, all = 0) {
  const free = subject === "owner", NO_CAP = 1_000_000_000;
  try { const r = await fetch(SB + "/rest/v1/rpc/ai_take", { method: "POST", headers: { apikey: SR, Authorization: "Bearer " + SR, "Content-Type": "application/json" }, body: JSON.stringify({ p_subject: subject, p_feature: feature, p_user_max: free ? NO_CAP : max, p_global_max: free ? NO_CAP : (all || 5000) }) }); return r.ok ? String(await r.json()) : "error"; } catch (_e) { return "error"; }
}
function untilPacificMidnight() {
  const now = new Date(), la = new Date(now.toLocaleString("en-US", { timeZone: "America/Los_Angeles" }));
  const next = new Date(la); next.setHours(24, 0, 30, 0); return next.getTime() - la.getTime();
}
// one Gemini call; a limit answer says how long to wait
async function gem(model, body, ms) {
  let r, t = "";
  try { r = await fetch("https://generativelanguage.googleapis.com/v1beta/models/" + encodeURIComponent(model) + ":generateContent", { signal: AbortSignal.timeout(ms), method: "POST", headers: { "Content-Type": "application/json", "x-goog-api-key": KEY() }, body: JSON.stringify(body) }); t = await r.text(); }
  catch (_e) { return { ok: false, kind: "fail" }; }
  let j = null; try { j = JSON.parse(t); } catch (_e) { /* not json */ }
  if (r.status === 429) {
    const det = JSON.stringify(j?.error?.details || []), msg = String(j?.error?.message || ""), delay = /"retryDelay":"(\d+(?:\.\d+)?)s"/.exec(det), daily = /PerDay|per day|daily/i.test(det + " " + msg);
    return { ok: false, kind: "limit", wait: daily ? untilPacificMidnight() : delay ? Math.ceil(Number(delay[1]) + 2) * 1000 : 60_000 };
  }
  if (r.status === 404 || r.status === 400 && /not (found|supported)|modalit/i.test(t)) return { ok: false, kind: "missing", status: r.status };
  if (!r.ok) return { ok: false, kind: "fail", status: r.status };
  return { ok: true, j };
}
// the speech models this key can use, best first (looked up once per start, so a renamed preview model is still found)
let TTS = null;
async function ttsModels() {
  if (TTS) return TTS;
  let names = [];
  try { const r = await fetch("https://generativelanguage.googleapis.com/v1beta/models?pageSize=1000", { headers: { "x-goog-api-key": KEY() } }); const j = await r.json(); names = (j.models || []).map((m) => String(m.name || "").replace(/^models\//, "")).filter((n) => /tts/i.test(n)); } catch (_e) { /* fall back below */ }
  const rank = (n) => (/pro/i.test(n) ? 50 : 0) + (/preview/i.test(n) ? 1 : 0) - (Number((/(\d+(?:\.\d+)?)/.exec(n) || [0, 0])[1]) || 0);
  names.sort((a, b) => rank(a) - rank(b));
  TTS = Array.from(new Set(TTS_PREF.concat(names, ["gemini-2.5-flash-preview-tts"])));
  return TTS;
}
// raw 16-bit PCM from Gemini into a WAV file every iPhone plays
function wav(pcm, rate) {
  const h = new ArrayBuffer(44), v = new DataView(h), w = (o, s) => { for (let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i)); };
  w(0, "RIFF"); v.setUint32(4, 36 + pcm.length, true); w(8, "WAVE"); w(12, "fmt "); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
  v.setUint32(24, rate, true); v.setUint32(28, rate * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); w(36, "data"); v.setUint32(40, pcm.length, true);
  const o = new Uint8Array(44 + pcm.length); o.set(new Uint8Array(h), 0); o.set(pcm, 44); return o;
}
const b64d = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
function b64e(u8) { let s = ""; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return btoa(s); }
// the answer as plain speech: no [n] numbers, no ** or bullets
const speakable = (s) => String(s || "").replace(/\s*\[\d{1,3}(?:\s*,\s*\d{1,3})*\]/g, "").replace(/\*\*/g, "").replace(/^[ \t]*[*\-•][ \t]+/gm, "").replace(/\n{2,}/g, "\n").trim();

// 5 Dec 2026 (Emmanuel: the voice note read the style line out loud, "Read this as if you are a friend…", then cut off): the speech model
// gets ONLY the answer's words, nothing else to read. Long answers are split at sentence ends into short pieces (a TTS call can stop early
// on long text), each piece is voiced, and the pieces are joined into one WAV, so the whole answer is spoken.
function pieces(say, max) {
  const out = [], parts = say.replace(/\n+/g, " \n").match(/[^.!?…\n]+[.!?…]*["')\]]*\s*|\n/g) || [say];
  let cur = "";
  for (const p of parts) { if ((cur + p).length > max && cur.trim()) { out.push(cur.trim()); cur = ""; } cur += p; }
  if (cur.trim()) out.push(cur.trim());
  return out.flatMap((x) => x.length <= max * 1.6 ? [x] : (x.match(new RegExp("[\\s\\S]{1," + max + "}(\\s|$)", "g")) || [x]).map((y) => y.trim()).filter(Boolean));
}
async function voicePiece(models, text) {
  let last = { ok: false, kind: "fail" };
  for (const model of models) {
    const r = await gem(model, { contents: [{ role: "user", parts: [{ text }] }], generationConfig: { responseModalities: ["AUDIO"], speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: "Kore" } } } } }, 90_000);
    if (!r.ok) { last = r; continue; }
    const part = (r.j?.candidates?.[0]?.content?.parts || []).find((p) => p.inlineData && p.inlineData.data);
    if (!part) { last = { ok: false, kind: "fail" }; continue; }
    let rate = Number((/rate=(\d+)/.exec(part.inlineData.mimeType || "") || [0, 24000])[1]) || 24000;
    let pcm = b64d(part.inlineData.data);
    // some voice models send a whole WAV file, not bare samples: take only its samples, or the header clicks inside the joined note
    if (pcm.length > 44 && pcm[0] === 82 && pcm[1] === 73 && pcm[2] === 70 && pcm[3] === 70) {
      const dv = new DataView(pcm.buffer, pcm.byteOffset, pcm.byteLength); let o = 12;
      while (o + 8 <= pcm.length) { const id = String.fromCharCode(pcm[o], pcm[o + 1], pcm[o + 2], pcm[o + 3]), n = dv.getUint32(o + 4, true);
        if (id === "fmt ") rate = dv.getUint32(o + 12, true) || rate;
        if (id === "data") { pcm = pcm.subarray(o + 8, Math.min(pcm.length, o + 8 + n)); break; }
        o += 8 + n + (n % 2); }
    }
    return { ok: true, model, pcm, rate };
  }
  return last;
}
async function note(text, _lang) {
  const say = speakable(text).slice(0, MAX_NOTE); if (!say) return { ok: false, kind: "empty" };
  const list = pieces(say, 650);
  let models = await ttsModels();
  const first = await voicePiece(models, list[0]); if (!first.ok) return first;
  models = [first.model].concat(models.filter((m) => m !== first.model));   // the model that worked goes first for the rest
  const got = [first];
  for (let i = 1; i < list.length; i += 3) {   // three pieces at a time
    const batch = await Promise.all(list.slice(i, i + 3).map((x) => voicePiece(models, x)));
    for (const b of batch) { if (!b.ok) return b; got.push(b); }
  }
  const rate = first.rate, gap = new Uint8Array(Math.round(rate * 0.18) * 2), all = [];
  got.forEach((g, i) => { if (i) all.push(gap); all.push(g.pcm.length % 2 ? g.pcm.subarray(0, g.pcm.length - 1) : g.pcm); });
  const pcm = new Uint8Array(all.reduce((n, a) => n + a.length, 0)); let o = 0; for (const a of all) { pcm.set(a, o); o += a.length; }
  const file = wav(pcm, rate);
  return { ok: true, model: first.model, audio: b64e(file), secs: Math.round((file.length - 44) / (rate * 2)), bytes: file.length, pieces: list.length };
}
async function hear(audio, mime, lang) {
  const prompt = "Write down exactly what the speaker says, in the language spoken" + (lang ? " (probably " + lang + ")" : "") + ". Output only the words, no quotes, no notes. If nobody speaks or it is only noise, output nothing.";
  let last = { ok: false, kind: "fail" };
  for (const model of MODELS) {
    const r = await gem(model, { contents: [{ parts: [{ inlineData: { mimeType: mime, data: audio } }, { text: prompt }] }], generationConfig: { temperature: 0, maxOutputTokens: 600 } }, 40_000);
    if (!r.ok) { last = r; continue; }
    const text = (r.j?.candidates?.[0]?.content?.parts || []).map((p) => p.text || "").join("").trim();
    return { ok: true, model, text: /^\(?(no speech|nothing|silence)\)?\.?$/i.test(text) ? "" : text.slice(0, 1500) };
  }
  return last;
}
const fail = (req, r) => r.kind === "limit" ? out(req, 429, { error: "limit", retry_at: new Date(Date.now() + (r.wait || 60_000)).toISOString() }) : out(req, 502, { error: r.kind === "empty" ? "empty" : "failed" });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors(req) });
  if (req.method !== "POST") return out(req, 405, { error: "post_only" });
  try {
    const body = await req.json().catch(() => ({}));
    if (body.action === "selftest") {
      const r = await fetch(SB + "/rest/v1/tx_cfg?id=eq.1&select=tick", { headers: { apikey: SR, Authorization: "Bearer " + SR } }); const cfg = r.ok ? (await r.json())[0] : null;
      if (!cfg || req.headers.get("x-tick") !== cfg.tick) return out(req, 403, { error: "no" });
      const models = await ttsModels(), n = await note("Hi! This is Misty. A strong hook names the problem in the first two seconds. Then you show the result you promised, fast, before people scroll away. Keep the first line short, put the words on screen, and cut every pause. If a video worked once, make the same format again with a new topic. That is how a series grows. Ask one clear question at the end, so people answer in the comments. Last point: post often, and look at which first seconds kept people watching.", "en");
      let h = null; if (n.ok) { const x = await hear(n.audio, "audio/wav", "en"); h = x.ok ? { model: x.model, words: x.text.split(/\s+/).filter(Boolean).length, hasHook: /hook/i.test(x.text), hasEnd: /comments|first seconds|watching/i.test(x.text), spokeStyle: /read this|warmly|voice message to a friend/i.test(x.text) } : { kind: x.kind }; }
      return out(req, 200, { ok: true, ttsModels: models.slice(0, 8), note: n.ok ? { model: n.model, secs: n.secs, bytes: n.bytes, pieces: n.pieces } : { kind: n.kind, status: n.status || 0 }, hear: h });
    }
    const w = await who(req);
    if (w.level === "out") return out(req, 401, { error: "sign_in" });
    if (body.action === "plate") {
      if (Deno.env.get("FOOD_VOICE_OFF") === "1") return out(req, 503, { error: "off" });
      const text = clip(body.text, PLATE_MAX); if (!text) return out(req, 400, { error: "empty" });
      if ((await take(w.level === "owner" ? "owner" : w.uid, "food-voice", PLATE_DAY, PLATE_ALL)) !== "ok") return out(req, 429, { error: "daily" });
      const r = await note(text, /^(en|de|es)$/.test(body.lang) ? body.lang : "en"); if (!r.ok) return fail(req, r);
      return out(req, 200, { ok: true, audio: r.audio, mime: "audio/wav", secs: r.secs });
    }
    if (w.level === "none") return out(req, 403, { error: "members_only" });
    const lang = /^(en|de|es)$/.test(body.lang) ? body.lang : "en", subject = w.level === "owner" ? "owner" : w.uid;
    if (body.action === "note") {
      const text = clip(body.text, 6000); if (!text) return out(req, 400, { error: "empty" });
      if ((await take(subject, "knowledge-note", NOTE_DAY)) !== "ok") return out(req, 429, { error: "daily" });
      const r = await note(text, lang); if (!r.ok) return fail(req, r);
      return out(req, 200, { ok: true, audio: r.audio, mime: "audio/wav", secs: r.secs });
    }
    if (body.action === "hear") {
      const audio = String(body.audio || ""), mime = /^audio\/[a-z0-9.+-]+$/i.test(body.mime || "") ? String(body.mime).split(";")[0] : "audio/mp4";
      if (!audio || audio.length > MAX_AUDIO * 4 / 3) return out(req, 400, { error: audio ? "too_big" : "empty" });
      if ((await take(subject, "knowledge-hear", HEAR_DAY)) !== "ok") return out(req, 429, { error: "daily" });
      const r = await hear(audio, mime, lang); if (!r.ok) return fail(req, r);
      return out(req, 200, { ok: true, text: r.text });
    }
    return out(req, 400, { error: "unknown_action" });
  } catch (_e) { return out(req, 500, { error: "server" }); }
});
