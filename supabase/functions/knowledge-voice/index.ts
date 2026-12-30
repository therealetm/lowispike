// LOWiSPIKE · knowledge-voice: the spoken voice of a food video (Creator Studio).
// 30 Dec 2026 (DECISIONS.md "the Creator Studio has no AI of its own"; Emmanuel: "Zero Gemini in Creator. No silent Gemini fallback,
// ever"): this function has no AI key and calls no AI provider. The person's OWN assistant speaks the words (helper.ts) and puts the
// sound file into the person's private folder; the page plays it into the video it makes on the phone.
//   POST {action:"voice", text, lang, ask_id, ui}   member: 202 {waiting} until it is there, then {ok, url} (works for one hour)
//   POST {action:"line"}                            member: nothing but {ok}: used by nobody but the deploy check
// Gone since that day: "note" (answers as voice notes), "hear" (a call) and "plate" (this same voice made with the app's key). The app
// stopped asking for the first two on 16 Dec 2026; whoever still does is told that the app is old.
import { helper, helperStop } from "./helper.ts";
const SB = Deno.env.get("SUPABASE_URL")!, SR = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, ANON = Deno.env.get("SUPABASE_ANON_KEY")!;
const ORIGINS = [/^https:\/\/therealetm\.github\.io$/, /^https:\/\/(www\.)?lowispike\.com$/, /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/, /^capacitor:\/\/localhost$/];
const VOICE_MAX = 700 /* letters: about 45 seconds */, LANG: Record<string, string> = { en: "English", de: "German", es: "Spanish" };
const OUT = { name: "voice", mime: ["audio/mpeg", "audio/mp4", "audio/wav"] };

function cors(req: Request): Record<string, string> {
  const o = req.headers.get("origin") || "";
  return { "Access-Control-Allow-Origin": ORIGINS.some((r) => r.test(o)) ? o : "https://therealetm.github.io", "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type", "Access-Control-Allow-Methods": "POST, OPTIONS", Vary: "Origin" };
}
const out = (req: Request, status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { ...cors(req), "Content-Type": "application/json" } });
const clip = (s: unknown, n: number) => String(s == null ? "" : s).replace(/\u0000/g, "").trim().slice(0, n);

async function rpcAs(auth: string, fn: string): Promise<boolean> {
  try { const r = await fetch(SB + "/rest/v1/rpc/" + fn, { method: "POST", headers: { apikey: ANON, Authorization: auth, "Content-Type": "application/json" }, body: "{}" }); return r.ok && (await r.json()) === true; } catch (_e) { return false; }
}
async function who(req: Request): Promise<{ level: "out" | "none" | "member"; uid: string }> {
  const auth = req.headers.get("authorization") || ""; if (!/^Bearer\s+\S+/.test(auth)) return { level: "out", uid: "" };
  let uid = "";
  try { const u = await fetch(SB + "/auth/v1/user", { headers: { apikey: ANON, Authorization: auth } }); if (u.ok) { const j = await u.json(); uid = typeof j?.id === "string" ? j.id : ""; } } catch (_e) { /* signed out */ }
  if (!uid) return { level: "out", uid: "" };
  return { level: (await rpcAs(auth, "is_app_owner")) || (await rpcAs(auth, "is_studio_member")) ? "member" : "none", uid };
}
/* an address of the finished file that works for one hour; "" while it is not there */
async function signed(path: string): Promise<string> {
  const r = await fetch(SB + "/storage/v1/object/sign/studio-assistant/" + path, { method: "POST", headers: { apikey: SR, Authorization: "Bearer " + SR, "Content-Type": "application/json" }, body: JSON.stringify({ expiresIn: 3600 }) });
  if (!r.ok) { await r.body?.cancel(); return ""; }
  const j = await r.json(), u = String(j?.signedURL || j?.signedUrl || ""); return u ? SB + "/storage/v1" + (u.startsWith("/") ? u : "/" + u) : "";
}
export const voicePrompt = (text: string, lang: string) => "Speak the words below as the voice of a short food video, in " + LANG[lang] + ": warm, calm and natural, like a friend at the table, at a normal pace, with your best natural voice for this language. " +
  "Say exactly these words, nothing before or after them, no music and no other sound. Make one sound file (MP3, M4A or WAV, under 3 MB) and put it at make_file.put_it_at. Then answer {\"done\": true}.\n\nTHE WORDS:\n" + text;

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors(req) });
  if (req.method !== "POST") return out(req, 405, { error: "post_only" });
  try {
    const body = await req.json().catch(() => ({})) as Record<string, unknown>, w = await who(req);
    if (w.level === "out") return out(req, 401, { error: "sign_in" });
    if (["plate", "note", "hear"].includes(String(body.action))) return out(req, 409, { error: "app_old" });
    if (w.level === "none") return out(req, 403, { error: "members_only" });
    if (body.action === "line") return out(req, 200, { ok: true });
    if (body.action === "voice") {
      const text = clip(body.text, VOICE_MAX), lang = LANG[String(body.lang)] ? String(body.lang) : "en"; if (!text) return out(req, 400, { error: "empty" });
      const h = await helper(w.uid, body.ask_id, body.ui || lang);
      await h.ask("voice", { kind: "voice", place: "the voice of a food video, Creator Studio", prompt: voicePrompt(text, lang), schema: { type: "object", properties: { done: { type: "boolean" } }, required: ["done"] }, lang: LANG[lang], out: OUT });
      const url = await signed(w.uid + "/asks/" + String(body.ask_id) + "/voice-out-" + OUT.name);
      return url ? out(req, 200, { ok: true, url }) : out(req, 502, { error: "helper_failed", why: "" });
    }
    return out(req, 400, { error: "unknown_action" });
  } catch (e) {
    const z = helperStop(e); if (z) return out(req, z.status, z.body);
    return out(req, 500, { error: "server" });
  }
});
