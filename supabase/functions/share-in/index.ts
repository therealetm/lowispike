// share-in: a link from TikTok, YouTube or Instagram becomes a For You post without opening the app (20 Dec 2026).
// The owner, 19 Dec 2026: "I want the shortest of shortcuts from, you watch a video on TikTok and then you can just copy a link and
// you don't have to open the app. To post this video into the shared cross-platform FYP."
//
// With a personal share key (an Apple Shortcut on iPhone, where a web app cannot be in the share sheet):
//   POST {key, url}                 -> the link is posted to For You as the key's owner. Answers one plain line for the Shortcut's
//                                      notification ("Posted to For You"); with format:"json" -> {ok, id, dup?, say} / {ok:false, error, say}.
//                                      lang: "en" | "de" | "es" picks the language of that line.
// Signed in (Authorization: Bearer <the app session>):
//   POST {action:"post", url}       -> the same, as the signed-in person (the Android / desktop share sheet page share-in/). {ok, id, dup?}
//   POST {action:"key_status"}      -> {ok, has, created_at, used_at, uses}
//   POST {action:"key_new"}         -> {ok, key}  the key, shown this once; it replaces any earlier key
//   POST {action:"key_revoke"}      -> {ok}       the key stops working at once
//   POST {action:"shortcut_set", link} -> owner only: the iCloud link of the signed shortcut ("" clears it)
// Anyone:
//   POST {action:"shortcut"}        -> {ok, link}
// Errors: link (no TikTok / YouTube / Instagram link), key, limit, off_topic (+why), removed, sign_in, not_owner, bad_action, fail.
//
// What a key can do: post one http(s) link on an allowed video host to For You as its owner. Nothing else: it reads nothing, changes
// nothing, deletes nothing and is no sign-in. The server keeps only a SHA-256 of it (public.share_keys); it is compared in constant
// time, never logged and never sent back. Limits: 12 posts an hour and 40 a day per person, 60 keyed calls an hour per address.
// The post gets the same check as a post made in the app (lowi-ai "linkcheck": the same prompt, the same daily allowance; when the
// check cannot answer, the post goes through) and someone removed from the community cannot post.
// SQL first: supabase/tx/share_in_20261220.sql. Deploy: supabase functions deploy share-in --no-verify-jwt
import { handle } from "./core.ts";
import type { IO } from "./core.ts";
import { checkPrompt, clip } from "./rules.ts";
import type { Meta } from "./rules.ts";

const URL0 = (Deno.env.get("SUPABASE_URL") || "").replace(/\/$/, ""), SERVICE = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "", ANON = Deno.env.get("SUPABASE_ANON_KEY") || "";
const MODELS = (Deno.env.get("GEMINI_MODEL") || "gemini-3.5-flash-lite,gemini-3.1-flash-lite,gemini-2.5-flash-lite").split(",").map((s) => s.trim()).filter(Boolean);
const CHECK_PER_DAY = 10, CHECK_ALL = 400; // lowi-ai LIMITS.linkcheck and GLOBAL: one allowance, whichever way the link came in

async function get(u: string, ms: number, init: RequestInit = {}) {
  const c = new AbortController(); const t = setTimeout(() => c.abort(), ms);
  try { return await fetch(u, { ...init, signal: c.signal }); } finally { clearTimeout(t); }
}
const db = (path: string, init: RequestInit = {}) => fetch(URL0 + "/rest/v1/" + path, { ...init, headers: { apikey: SERVICE, Authorization: "Bearer " + SERVICE, "Content-Type": "application/json", ...(init.headers || {}) } });

const io: IO = {
  db,
  async user(req) {
    const auth = req.headers.get("authorization") || "";
    if (!/^Bearer\s+\S+/.test(auth) || !URL0 || !ANON) return "";
    try { const r = await fetch(URL0 + "/auth/v1/user", { headers: { apikey: ANON, Authorization: auth } }); if (!r.ok) return ""; const u = await r.json(); return typeof u?.id === "string" ? u.id : ""; } catch (_e) { return ""; }
  },
  async owner(req) {
    const auth = req.headers.get("authorization") || "";
    if (!/^Bearer\s+\S+/.test(auth) || !URL0 || !ANON) return false;
    try { const r = await fetch(URL0 + "/rest/v1/rpc/is_app_owner", { method: "POST", headers: { apikey: ANON, Authorization: auth, "Content-Type": "application/json" }, body: "{}" }); return r.ok && (await r.json()) === true; } catch (_e) { return false; }
  },
  // public.fn_rate_take (supabase/tx/rate_media_20261209.sql). When the counter itself does not answer, the call goes on.
  async rate(bucket, subject, max, global) {
    try { const r = await db("rpc/fn_rate_take", { method: "POST", body: JSON.stringify({ p_bucket: bucket, p_subject: subject, p_max: max, p_global: global }) }); return r.ok ? (await r.json()) !== false : true; } catch (_e) { return true; }
  },
  // TikTok: our own tiktok-meta (it also stores the cover, whose own link would expire). YouTube: its public oEmbed. Instagram: none.
  async meta(url, plat): Promise<Meta | null> {
    try {
      if (plat === "tiktok") {
        const r = await get(URL0 + "/functions/v1/tiktok-meta", 15000, { method: "POST", headers: { "Content-Type": "application/json", apikey: ANON, Authorization: "Bearer " + ANON }, body: JSON.stringify({ url }) });
        const j = await r.json(); const m = j && j.meta; return m ? { title: m.title, author: m.author, handle: m.handle, thumb: m.thumb, vid: m.vid } : null;
      }
      if (plat === "youtube") {
        const r = await get("https://www.youtube.com/oembed?format=json&url=" + encodeURIComponent(url), 6000);
        if (!r.ok) return null; const j = await r.json(); return { title: clip(j.title, 300), author: clip(j.author_name, 80) };
      }
    } catch (_e) { /* no preview: the post still goes */ }
    return null;
  },
  async check(uid, title, url, lang) {
    const key = Deno.env.get("GEMINI_API_KEY") || ""; if (!key) return { fits: true, why: "" };
    const t = await db("rpc/ai_take", { method: "POST", body: JSON.stringify({ p_subject: uid, p_feature: "linkcheck", p_user_max: CHECK_PER_DAY, p_global_max: CHECK_ALL }) });
    if (!t.ok || String(await t.json()) !== "ok") return { fits: true, why: "" };
    const body = { contents: [{ role: "user", parts: [{ text: checkPrompt(title, url, lang) }] }], generationConfig: { temperature: 0, maxOutputTokens: 200, responseMimeType: "application/json", responseSchema: { type: "OBJECT", properties: { fits: { type: "BOOLEAN" }, why: { type: "STRING" } }, required: ["fits"] } } };
    for (const model of MODELS) {
      const r = await get("https://generativelanguage.googleapis.com/v1beta/models/" + encodeURIComponent(model) + ":generateContent", 12000, { method: "POST", headers: { "Content-Type": "application/json", "x-goog-api-key": key }, body: JSON.stringify(body) });
      if (r.status === 404 || r.status === 400 && /not found|not supported|unknown model/i.test(await r.clone().text())) continue;
      if (!r.ok) return { fits: true, why: "" };
      const j = await r.json(); const txt = j?.candidates?.[0]?.content?.parts?.map((p: { text?: string }) => p.text || "").join("") || "";
      try { const o = JSON.parse(txt); return { fits: o.fits !== false, why: clip(o.why, 200) }; } catch (_e) { return { fits: true, why: "" }; }
    }
    return { fits: true, why: "" };
  },
  // the address Cloudflare saw, which the caller cannot set
  ip: (req) => String(req.headers.get("cf-connecting-ip") || req.headers.get("x-real-ip") || (req.headers.get("x-forwarded-for") || "").split(",")[0] || "?").trim().slice(0, 60),
  now: () => Date.now(),
  rnd: () => crypto.getRandomValues(new Uint32Array(1))[0] / 4294967296,
};

Deno.serve(async (req) => {
  try { return await handle(req, io); }
  catch (_e) { return new Response(JSON.stringify({ ok: false, error: "fail" }), { status: 500, headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": "https://therealetm.github.io" } }); }
});
