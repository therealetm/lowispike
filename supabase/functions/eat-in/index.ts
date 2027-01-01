/* eat-in (1 Jan 2027): the Kitchen, heard by the person's OWN assistant instead of the app's AI. The owner: "we have to do it in a way
   where it's always their coins being used to generate stuff". No model is asked here and no key of one is held.
     phone, with its session:   POST {action: 'open' | 'get' | 'done', hash, lang}   the phone made the address; only its hash comes here
     assistant, no sign-in:     GET  /eat-in/<token>         what to ask, and how to send the meals back
                                POST /eat-in/<token>/done    {meals: [...], never, avoid, budget, goal, kids}    (or GET ...?data=<JSON>)
   Medicine, illnesses and blood results are never taken: the phone asks for them itself and keeps them. Nothing said is logged.
   Table and functions: supabase/tx/eat_in_20270101.sql. */
import { cleanHeard, KINDS, TAGS } from "./eat.ts";
type Row = Record<string, unknown>;
const URL0 = Deno.env.get("SUPABASE_URL") || "", ANON = Deno.env.get("SUPABASE_ANON_KEY") || "", KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
const ORIGINS = [/^https:\/\/therealetm\.github\.io$/, /^https:\/\/(www\.)?lowispike\.com$/, /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/, /^capacitor:\/\/localhost$/];
const LANG: Row = { en: "English", de: "German", es: "Spanish" }, UUID = /^[0-9a-f-]{36}$/, HASH = /^[0-9a-f]{64}$/, TOKEN = /^[A-Za-z0-9_-]{40,60}$/, MAX = 24_576;
const OPEN = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "content-type", "Access-Control-Allow-Methods": "GET, POST, OPTIONS", "Cache-Control": "no-store", "X-Robots-Tag": "noindex", "Referrer-Policy": "no-referrer" };
const say = (status: number, body: unknown) => new Response(JSON.stringify(body, null, 1), { status, headers: { ...OPEN, "Content-Type": "application/json; charset=utf-8" } });
const cors = (req: Request): Record<string, string> => { const o = req.headers.get("origin") || ""; return { "Access-Control-Allow-Origin": ORIGINS.some((r) => r.test(o)) ? o : "https://lowispike.com", "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type", "Access-Control-Allow-Methods": "POST, OPTIONS", Vary: "Origin" }; };
const out = (req: Request, status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { ...cors(req), "Content-Type": "application/json", "Cache-Control": "no-store" } });
async function call(fn: string, args: Row): Promise<unknown> {
  const r = await fetch(URL0 + "/rest/v1/rpc/" + fn, { method: "POST", headers: { apikey: KEY, Authorization: "Bearer " + KEY, "Content-Type": "application/json" }, body: JSON.stringify(args) });
  if (!r.ok) { await r.body?.cancel(); throw new Error("db"); } return await r.json();
}
const sha256 = async (t: string) => Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(t)))).map((b) => b.toString(16).padStart(2, "0")).join("");
async function userId(req: Request): Promise<string> {
  const auth = req.headers.get("authorization") || ""; if (!/^Bearer\s+\S+/.test(auth)) return "";
  try { const r = await fetch(URL0 + "/auth/v1/user", { headers: { apikey: ANON, Authorization: auth } }); if (!r.ok) { await r.body?.cancel(); return ""; } const u = await r.json(); return typeof u?.id === "string" && UUID.test(u.id) ? u.id : ""; } catch (_e) { return ""; }
}

/* what an assistant reads. In English; it talks to the person in their own language */
export function doc(lang: string, url: string): Row {
  const L = String(LANG[lang] || "English");
  return {
    what_this_is: "LOWiSPIKE is a food app. The person who gave you this link wants to tell you ONCE what they usually eat. You write it down as a short list of meals and send it to the app. The app does the rest. Nothing is made, posted or paid.",
    do_this: [
      "1. Talk " + L + ", short and friendly. If your person has already told you what they eat, go to step 2 and ask nothing. If not, ask this one question and wait: what do you eat and drink on a normal day, where do you buy it, what does it cost? They may type, send a voice message or photos of receipts.",
      "2. Work out their usual eating: one entry per dish or drink they really have, not per ingredient, at most 30. Estimate what they did not say. Do not ask about every number.",
      "3. Send it: POST " + url + "/done with Content-Type application/json, in the shape below. If you cannot send a POST, open " + url + "/done?data=<the same JSON, URL-encoded>.",
      "4. The answer says ok: true. Only then tell them, in " + L + ": it is in LOWiSPIKE now, they can go back to the app and will find their meals in the Kitchen. Any other answer says what to do.",
    ],
    shape: {
      meals: [{ name: "short and plain, in " + L + ", the way they call it", k: "the kind, from kinds", slot: "b breakfast | l lunch | s snack | d dinner | x drink", week: "times in a normal week: every day = 7, twice a day = 14, once a month = 0.25", kcal: "for the portion they have, one time", carbs: "grams", eur: "what one costs them, in euros", min: "minutes until it is ready to eat; bought on the way = 5" }],
      never: "foods they refuse, separated by commas; leave out if not said", avoid: "list from avoid_words, only what they said they do not tolerate or do not eat; leave out if not said", budget: "euros for food per week; leave out if not said", goal: "lose | sugar | keep; leave out if not said", kids: "how many children eat with them; leave out if not said",
    },
    example: { meals: [{ name: "Porridge", k: "porridge", slot: "b", week: 7, kcal: 380, carbs: 62, eur: 0.8, min: 8 }, { name: "Burger & fries", k: "burger", slot: "d", week: 2, kcal: 1050, carbs: 105, eur: 10.5, min: 5 }] },
    kinds: KINDS, kinds_help: "rollsmeal = filled rolls together with a soft drink; roll = any bread or roll; snackbag = pastry or snacks from a bakery; ramen = instant noodles; rice = rice with meat or sauce; ok = food without much starch or sugar (eggs, salad, meat or fish with vegetables, plain yoghurt, water, unsweetened coffee or tea); other = only when nothing fits",
    avoid_words: TAGS,
    leave_out: "Never send medicine, illnesses, pregnancy or blood results, also when they tell you: the app asks for those itself and keeps them on the phone. Give no medical advice.",
  };
}
const TOO_OLD = { ok: false, error: "link_too_old", say_to_your_person: "This LOWiSPIKE link is too old. Please tap the button in the Kitchen again and give me the new one." };
const TAKEN = { ok: false, error: "already_in_the_app", say_to_your_person: "These meals are already in LOWiSPIKE. To tell more, tap the button in the Kitchen again and give me the new link." };
async function assistant(req: Request, token: string, act: string): Promise<Response> {
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: OPEN });
  if (req.method !== "GET" && req.method !== "POST") return new Response(null, { status: 405, headers: { ...OPEN, Allow: "GET, POST, OPTIONS" } });
  const hash = await sha256(token), url = URL0 + "/functions/v1/eat-in/" + token, bot = /slackbot|twitterbot|whatsapp|telegrambot|discordbot|linkedinbot|skypeuripreview|facebookexternalhit/i.test(req.headers.get("user-agent") || "");
  try {
    const st = await call("eat_in_see", { p_hash: hash, p_real: !bot }) as Row | null;
    if (!st) return say(404, TOO_OLD); if (st.state === "done") return say(409, TAKEN); if (st.over === true) return say(429, { ok: false, error: "opened_too_often", ...TOO_OLD });
    if (!act) return say(200, doc(String(st.lang), url));
    let raw = ""; if (req.method === "POST") { if (Number(req.headers.get("content-length") || 0) > MAX) return say(413, { ok: false, error: "too_long", try: "At most 30 meals with short names." }); raw = await req.text(); } else raw = new URL(req.url).searchParams.get("data") || "";
    if (raw.length > MAX) return say(413, { ok: false, error: "too_long", try: "At most 30 meals with short names." });
    let j: Row = {}; try { const v = JSON.parse(raw); j = Array.isArray(v) ? { meals: v } : v && typeof v === "object" ? v as Row : {}; } catch (_e) { return say(400, { ok: false, error: "not_json", try: "Send JSON like example on " + url }); }
    const h = cleanHeard(j); delete h.care; delete h.blood;
    if (!(h.meals as unknown[]).length) return say(400, { ok: false, error: "no_meals", try: "Each meal needs name, k, slot, week (more than 0), kcal, carbs, eur, min. See example on " + url });
    const put = await call("eat_in_put", { p_hash: hash, p_heard: h });
    return put === "ok" ? say(200, { ok: true, meals: (h.meals as unknown[]).length, tell_your_person: "It is in LOWiSPIKE. Go back to the app, your meals are in the Kitchen." }) : put === "done" ? say(409, TAKEN) : put === "bad" ? say(413, { ok: false, error: "too_long", try: "At most 30 meals with short names." }) : say(404, TOO_OLD);
  } catch (_e) { return say(503, { ok: false, error: "try_again", try: "Do the same once more in a minute." }); }
}

Deno.serve(async (req) => {
  const seg = new URL(req.url).pathname.split("/").filter(Boolean), i = seg.lastIndexOf("eat-in"), rest = i < 0 ? seg : seg.slice(i + 1);
  if (rest.length) return TOKEN.test(rest[0]) && (rest.length === 1 || rest.length === 2 && rest[1] === "done") ? await assistant(req, rest[0], rest[1] || "") : say(404, TOO_OLD);
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: cors(req) });
  if (req.method !== "POST") return out(req, 405, { error: "method" });
  let b: Row = {}; try { b = await req.json(); } catch (_e) { return out(req, 400, { error: "bad_request" }); }
  const hash = String(b?.hash || ""); if (!HASH.test(hash) || !/^(open|get|done)$/.test(String(b.action))) return out(req, 400, { error: "bad_request" });
  const uid = await userId(req); if (!uid) return out(req, 401, { error: "sign_in" });
  try {
    if (b.action === "open") { const r = await call("eat_in_open", { p_uid: uid, p_hash: hash, p_lang: String(b.lang || "en").slice(0, 2) }); return r === "ok" ? out(req, 200, { ok: true }) : out(req, r === "limit" ? 429 : 400, { error: r === "limit" ? "limit" : "bad_request" }); }
    if (b.action === "get") return out(req, 200, { ok: true, ...(await call("eat_in_get", { p_uid: uid, p_hash: hash }) as Row) });
    return out(req, 200, { ok: true, wiped: (await call("eat_in_done", { p_uid: uid, p_hash: hash })) === true });
  } catch (_e) { return out(req, 503, { error: "busy" }); }
});
