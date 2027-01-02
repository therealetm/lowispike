/* eat-in (1 Jan 2027): the Kitchen, heard by the person's OWN assistant instead of the app's AI. The owner: "we have to do it in a way
   where it's always their coins being used to generate stuff". No model is asked here and no key of one is held.
     phone, with its session:   POST {action: 'open' | 'get' | 'done', hash, lang}   the phone made the address; only its hash comes here
     assistant, no sign-in:     GET  /eat-in/<token>         what to ask, and how to send the meals back
                                POST /eat-in/<token>/done    {meals: [...], never, avoid, budget, goal, kids}    (or GET ...?data=<JSON>)
   Medicine, illnesses and blood results are never taken: the phone asks for them itself and keeps them. Nothing said is logged.
   Table and functions: supabase/tx/eat_in_20270101.sql.
   The same evening: the owner fills in somebody's Kitchen (eat-gift.js). POST, with a session:
     owner only   {action: 'gift_put', to, heard?, way?, video, note} -> {id, upload}   {action: 'gift_ready', to, id}   {action: 'gift_state', to}
     a key of the owner's helper instead of a session  {action: 'key_meals', key, to, heard, way, note}   {action: 'key_bring', key, hash, who}
       -> GET <hash's token>: what the owner's assistant may bring (the video, the meals) for the people named in that key
     anyone, own  {action: 'gift_get'} -> {gift: {id, heard, video, at} | null}         {action: 'gift_done', id, what: 'foods' | 'all'}
   The meals are wiped once the phone has them; the video is a private file with an address that works for an hour.
   Table and functions: supabase/tx/kitchen_gifts_20270101.sql. */
import { AT, cleanHeard, KINDS, TAGS } from "./eat.ts";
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

/* ---------- the owner fills in somebody's Kitchen ---------- */
const GIFT = /^gift_(put|ready|state|get|done)$/, BUCKET = "/storage/v1/object/", SVC = { apikey: KEY, Authorization: "Bearer " + KEY, "Content-Type": "application/json" };
async function isOwner(req: Request): Promise<boolean> {
  try { const r = await fetch(URL0 + "/rest/v1/rpc/is_app_owner", { method: "POST", headers: { apikey: ANON, Authorization: req.headers.get("authorization") || "", "Content-Type": "application/json" }, body: "{}" }); if (!r.ok) { await r.body?.cancel(); return false; } return (await r.json()) === true; } catch (_e) { return false; }
}
async function signed(what: string, path: string, body: Row, more: Record<string, string> = {}): Promise<string> {
  const r = await fetch(URL0 + BUCKET + what + "studio-assistant/" + path, { method: "POST", headers: { ...SVC, ...more }, body: JSON.stringify(body) }); if (!r.ok) { await r.body?.cancel(); return ""; }
  const j = await r.json(), rel = String(j?.url || j?.signedURL || j?.signedUrl || ""); return rel ? URL0 + "/storage/v1" + (rel.startsWith("/") ? rel : "/" + rel) : "";
}
async function drop(files: unknown): Promise<void> { const l = (Array.isArray(files) ? files : []).map(String).filter((f) => /^[0-9a-f-]{36}\/kitchen\/[0-9a-f-]{36}\.mp4$/.test(f)); if (l.length) await fetch(URL0 + BUCKET + "studio-assistant", { method: "DELETE", headers: SVC, body: JSON.stringify({ prefixes: l }) }).then((r) => r.body?.cancel()).catch(() => undefined); }
async function gift(req: Request, b: Row, uid: string): Promise<Response> {
  const a = String(b.action), id = String(b.id || ""), to = String(b.to || "");
  if (a === "gift_get") {
    const g = await call("kitchen_gift_get", { p_uid: uid }) as Row | null; if (!g || g.waits === true && !g.video) return out(req, 200, { ok: true, gift: null });
    return out(req, 200, { ok: true, gift: { id: g.id, heard: g.waits === true ? null : g.heard || null, at: g.at, video: g.video ? await signed("sign/", String(g.video), { expiresIn: 3600 }) : "" } });
  }
  if (a === "gift_done") { const what = String(b.what || ""); if (!UUID.test(id) || !/^(foods|all)$/.test(what)) return out(req, 400, { error: "bad_request" }); const r = await call("kitchen_gift_done", { p_uid: uid, p_id: id, p_what: what }) as Row; await drop(r?.files); return out(req, 200, { ok: true }); }
  if (!UUID.test(to)) return out(req, 400, { error: "bad_request" }); if (!(await isOwner(req))) return out(req, 403, { error: "owner_only" });
  if (a === "gift_state") { const g = await call("kitchen_gift_get", { p_uid: to }) as Row | null; return out(req, 200, { ok: true, state: g ? { at: g.at, taken: g.taken, video: !!g.video } : null }); }
  if (a === "gift_ready") {
    if (!UUID.test(id)) return out(req, 400, { error: "bad_request" }); if (!(await signed("sign/", to + "/kitchen/" + id + ".mp4", { expiresIn: 60 }))) return out(req, 409, { error: "no_file" });
    const r = await call("kitchen_gift_ready", { p_uid: to, p_id: id }) as Row | null; if (!r) return out(req, 409, { error: "gone" }); if (r.old) await drop([r.old]); return out(req, 200, { ok: true });
  }
  let heard: Row | null = null; if (b.heard && typeof b.heard === "object") { const h = cleanHeard(b.heard as Row); delete h.care; delete h.blood; if (!(h.meals as unknown[]).length) return out(req, 400, { error: "no_meals" }); heard = /^(strict|slow)$/.test(String(b.way)) ? { ...h, way: b.way } : h; }
  const g = await call("kitchen_gift_put", { p_by: uid, p_uid: to, p_heard: heard, p_video: b.video === true, p_note: b.note === true }) as Row | null; if (!g) return out(req, 400, { error: "bad_request" }); if (g.stale) await drop([g.stale]);
  const up = g.pending ? await signed("upload/sign/", String(g.pending), {}, { "x-upsert": "true" }) : ""; if (g.pending && !up) return out(req, 503, { error: "busy" });
  return out(req, 200, { ok: true, id: g.id, upload: up });
}

/* ---------- keys: the owner's helper fills in, the owner's assistant brings (supabase/tx/kitchen_helper_20270101.sql) ---------- */
type Who = { uid: string; name: string; video: boolean; meals: boolean };
const MEAL_SHAPE = { name: "short and plain, the way they call it", k: "the kind, from kinds", slot: "b breakfast | l lunch | s snack | d dinner | x drink", week: "times in a normal week: every day = 7", kcal: "for the portion they have, one time", carbs: "grams", eur: "what one costs them, in euros", min: "minutes until it is ready to eat; bought on the way = 5" };
async function helper(b: Row): Promise<Response> {
  const k = TOKEN.test(String(b.key || "")) ? await call("kitchen_key", { p_hash: await sha256(String(b.key)) }) as Row | null : null; if (!k || k.kind !== "fill") return say(403, { ok: false, error: "no_key" });
  if (b.action === "key_meals") {
    const h = cleanHeard((b.heard || {}) as Row); delete h.care; delete h.blood; if (!UUID.test(String(b.to)) || !(h.meals as unknown[]).length) return say(400, { ok: false, error: "bad_request" });
    const g = await call("kitchen_gift_meals", { p_by: k.by, p_uid: b.to, p_heard: /^(strict|slow)$/.test(String(b.way)) ? { ...h, way: b.way } : h, p_note: b.note === true }) as Row | null; if (g?.stale) await drop([g.stale]); return g ? say(200, { ok: true, meals: (h.meals as unknown[]).length }) : say(400, { ok: false, error: "nobody" });
  }
  const who = (Array.isArray(b.who) ? b.who as Row[] : []).filter((w) => w && UUID.test(String(w.uid))).map((w) => ({ uid: String(w.uid), name: String(w.name || "").replace(/[<>]/g, "").slice(0, 40), video: w.video === true, meals: w.meals === true, way: w.way === "slow" ? "slow" : "strict" }));
  return say(200, { ok: HASH.test(String(b.hash)) && who.length > 0 && (await call("kitchen_key_bring", { p_hash: b.hash, p_who: who })) === true });
}
/* one file name for one key and one person, so that opening the address again changes nothing */
async function fileOf(hash: string, uid: string): Promise<string> { const h = await sha256(hash + uid); return uid + "/kitchen/" + [h.slice(0, 8), h.slice(8, 12), h.slice(12, 16), h.slice(16, 20), h.slice(20, 32)].join("-") + ".mp4"; }
async function bring(req: Request, hash: string, url: string, k: Row, act: string): Promise<Response> {
  const list = (Array.isArray(k.who) ? k.who : []) as (Who & { way: string })[], n = (w: Who) => w.name;
  if (!act) {
    const people: Row[] = []; for (const w of list) people.push({ name: w.name, ...(w.video ? { video_put_to: await signed("upload/sign/", await fileOf(hash, w.uid), {}, { "x-upsert": "true" }), when_the_video_is_up: url + "/done?video=" + encodeURIComponent(w.name) } : {}), ...(w.meals ? { send_meals_to: url + "/done?meals=" + encodeURIComponent(w.name) } : {}) });
    return say(200, {
      what_this_is: "LOWiSPIKE is the food app of the person who gave you this link. You already made these people a video 'what I eat in a day', the usual day beside the better one. Put each finished video into that person's Kitchen in the app. Only that person will see it there.",
      do_this: [
        "1. Use the finished video you already have. Make nothing new and spend nothing. If you no longer have it, say so and stop.",
        "2. First, for each person with send_meals_to: POST the meals of their USUAL day, as they are in their video (not the better versions), to that address as JSON in the shape below. If you cannot send a POST, open the same address with &data=<the same JSON, URL-encoded>.",
        "3. For each person with video_put_to: PUT the MP4 bytes (100 MB at most) to that address with the headers Content-Type: video/mp4 and x-upsert: true. The address works for about two hours; open this page again for a new one.",
        "4. Then open when_the_video_is_up. The answer must say ok: true. If it does not, it says what to do.",
        "5. Only after every ok: true tell your person: it is in the app.",
      ],
      people, shape: { meals: [MEAL_SHAPE] }, example: { meals: [{ name: "Porridge", k: "porridge", slot: "b", week: 7, kcal: 380, carbs: 62, eur: 0.8, min: 8 }] }, kinds: KINDS,
      leave_out: "Never send illnesses, medicine or blood results, and never the reason why somebody eats a certain way.",
    });
  }
  const q = new URL(req.url).searchParams, v = q.get("video"), m = q.get("meals"), w = list.find((x) => n(x) === (v || m)); if (!w || v && !w.video || m && !w.meals) return say(404, { ok: false, error: "nobody", try: "Open " + url + " and use the addresses in people." });
  if (v) {
    const f = await fileOf(hash, w.uid); if (!(await signed("sign/", f, { expiresIn: 60 }))) return say(409, { ok: false, error: "no_video_yet", try: "PUT the MP4 to video_put_to first. Open " + url + " for a new address." });
    const r = await call("kitchen_gift_video", { p_by: k.by, p_uid: w.uid, p_video: f }) as Row | null; if (!r) return say(400, { ok: false, error: "nobody" }); if (r.old) await drop([r.old]); return say(200, { ok: true, video_for: w.name });
  }
  const raw = req.method === "POST" ? await req.text() : q.get("data") || ""; if (raw.length > MAX) return say(413, { ok: false, error: "too_long", try: "At most 30 meals with short names." });
  let j: Row = {}; try { const x = JSON.parse(raw); j = Array.isArray(x) ? { meals: x } : x && typeof x === "object" ? x as Row : {}; } catch (_e) { return say(400, { ok: false, error: "not_json", try: "Send JSON like example on " + url }); }
  const h = cleanHeard(j); delete h.care; delete h.blood; if (!(h.meals as unknown[]).length) return say(400, { ok: false, error: "no_meals", try: "Each meal needs name, k, slot, week (more than 0), kcal, carbs, eur, min. See example on " + url });
  const g = await call("kitchen_gift_meals", { p_by: k.by, p_uid: w.uid, p_heard: { ...h, way: w.way }, p_note: !w.video }) as Row | null; if (g?.stale) await drop([g.stale]); return g ? say(200, { ok: true, meals_for: w.name, meals: (h.meals as unknown[]).length }) : say(400, { ok: false, error: "nobody" });
}

/* 1 Jan 2027, night: how it writes to somebody who hardly reads; the same words as TALKTO in studio/connect-core.js (tests/vlog-guide-20270101.test.cjs) */
export const TALK = 'HOW YOU WRITE TO YOUR PERSON: they hardly read, think of an 8 or 80 year old. Every message, in their language: one BIG heading, max 5 words (Markdown #, one emoji), then one line, max 12 words: the one thing to do next, or that there is nothing to do. No lists, no technical words.';
/* 2 Jan 2027: the call goes on over the app (a small picture of the assistant stays on the screen), so it can lead the person on instead of only saying
   "go back". The words on the screen in their language, as they stand in eat-kitchen.js and eat-shop.js (tests/call-guide-20270102.test.cjs) */
export const SEE: Record<string, string[]> = {
  en: ["Kitchen", "Make my vlog", "Shopping list", "Next meal", "Show me how", "Your day, two ways", "Change my meals"],
  de: ["Küche", "Meinen Vlog machen", "Einkaufsliste", "Nächste Mahlzeit", "Zeig mir, wie", "Dein Tag, zweimal", "Meine Mahlzeiten ändern"],
  es: ["Cocina", "Hacer mi vlog", "Lista de la compra", "Próxima comida", "Enséñame cómo", "Tu día, de dos formas", "Cambiar mis comidas"],
};
export function stay(lang: string): Row {
  const w = SEE[lang] || SEE.en;
  return {
    when: "After ok: true, and only while you are on a call. Do not hang up and do not just send them away: say \"Stay on the line. Open LOWiSPIKE now, I come with you.\" The call keeps running over the app. In the chat without a call: send only the All good message.",
    how: "You cannot see their screen. One small step at a time: say what to tap with the exact words on the button, then ask \"Do you see it?\" and wait. They see something else: ask what stands at the top, and start from there. Is a thing not there, go on with the next. They want to stop: stop at once.",
    steps: [
      'In LOWiSPIKE, tap the four small circles at the bottom, then "' + w[0] + '" at the top. Their meals are there now, each with a better version.',
      '"' + w[3] + '": what to eat next, close to what they like. "' + w[4] + '" shows how to cook it, step by step.',
      '"' + w[2] + '": everything to buy for the week, in one tap.',
      '"' + w[5] + '": what they eat now beside the better day.',
      '"' + w[1] + '": a short video of their day, before and after, with them in it. Only if they want one.',
      '"' + w[6] + '": something is wrong or missing? Here they change it.',
    ],
    end: "Last words: \"That is all. The next time you eat, take a photo in LOWiSPIKE.\" Then they may hang up.",
  };
}
/* what an assistant reads. In English; it talks to the person in their own language */
export function doc(lang: string, url: string): Row {
  const L = String(LANG[lang] || "English");
  return {
    what_this_is: "LOWiSPIKE is a food app. The person who gave you this link wants to tell you ONCE what they usually eat. You write it down as a short list of meals and send it to the app. The app does the rest. Nothing is made, posted or paid.",
    write_to_them: TALK + ' If they have not told you what they eat, your first message is: "# \u{1F4DE} Call me" and "Tap the phone at the top. I ask, you just talk." and as a second line "No call? Send a voice message." After ok: true: "# \u2705 All good!" and "Go back to LOWiSPIKE. Your meals are in the Kitchen."',
    do_this: [
      "1. Talk " + L + ", short and friendly. If your person has already told you what they eat, go to step 2 and ask nothing. If not, offer the call first, then a voice message, then typing (leave out what you cannot do). Then YOU lead, as in `questions`: one small question at a time, wait for the answer, then the next. They never have to think of everything at once.",
      "2. Work out their usual eating: one entry per dish or drink they really have, not per ingredient, at most 30. Estimate what they did not say. Do not ask about every number.",
      "3. Send it: POST " + url + "/done with Content-Type application/json, in the shape below. If you cannot send a POST, open " + url + "/done?data=<the same JSON, URL-encoded>.",
      "4. The answer says ok: true. Only then tell them, in " + L + ": it is in LOWiSPIKE now, they can go back to the app and will find their meals in the Kitchen. On a call: stay on the line and show them, as in `then_guide_them`. Any other answer says what to do.",
    ],
    then_guide_them: stay(lang),
    questions: {
      how: "On a call and in the chat: one question per turn, max 12 words, with an example so they know what you mean. Skip what they already said. They say everything in one go: fine, take it and only ask what is missing. They say enough, or do not know: stop asking and estimate.",
      ask: ["What is your normal day like? Work, school, at home?", "How do you get there? Train, bus, car, on foot?", "What do you eat in the morning? Bread, cereal, nothing?", "And at lunch?", "Anything in between? Something sweet, a snack?", "What do you eat in the evening?", "What do you drink? Coffee with sugar, cola, juice?", "Where do you eat each of them? Kitchen, train, desk, sofa?", "Which of these do you have nearly every day?", "Where do you buy it, and about how much is it a week?"],
      receipts_once: "At the very end, one time, as an offer: \"Do you use a shop app, like Aldi or Lidl? Send me screenshots of your receipts. Only if you feel like it, you do not have to.\" No answer or no: go on without them.",
      shop_account: "Never ask for a password and never take one in the chat; if they send one, do not use it, and tell them to change it. If they want help with getting the receipts: say where the shop app keeps them, or, if you have a browser they can take over, open the shop's own page and let them sign in there themselves. Only look at receipts: buy, order and change nothing.",
    },
    shape: {
      meals: [{ name: "short and plain, in " + L + ", the way they call it", k: "the kind, from kinds", slot: "b breakfast | l lunch | s snack | d dinner | x drink", week: "times in a normal week: every day = 7, twice a day = 14, once a month = 0.25", kcal: "for the portion they have, one time", carbs: "grams", eur: "what one costs them, in euros", min: "minutes until it is ready to eat; bought on the way = 5", at: "where they eat it, from at_words; leave out if not said" }],
      day: { work: AT_WORK, way: AT_WAY, note: "the rest of what they told about their day, short, no names, no addresses; leave out if nothing" },
      never: "foods they refuse, separated by commas; leave out if not said", avoid: "list from avoid_words, only what they said they do not tolerate or do not eat; leave out if not said", budget: "euros for food per week; leave out if not said", goal: "lose | sugar | keep; leave out if not said", kids: "how many children eat with them; leave out if not said",
    },
    example: { meals: [{ name: "Porridge", k: "porridge", slot: "b", week: 7, kcal: 380, carbs: 62, eur: 0.8, min: 8 }, { name: "Burger & fries", k: "burger", slot: "d", week: 2, kcal: 1050, carbs: 105, eur: 10.5, min: 5, at: "couch" }], day: { work: "desk", way: "train" } },
    kinds: KINDS, kinds_help: "rollsmeal = filled rolls together with a soft drink; roll = any bread or roll; snackbag = pastry or snacks from a bakery; ramen = instant noodles; rice = rice with meat or sauce; ok = food without much starch or sugar (eggs, salad, meat or fish with vegetables, plain yoghurt, water, unsweetened coffee or tea); other = only when nothing fits",
    avoid_words: TAGS, at_words: AT, why_the_day: "From the day and the places the app makes their vlog 'What I eat in a day'. So it shows their real day.",
    leave_out: "Never send medicine, illnesses, pregnancy or blood results, also when they tell you: the app asks for those itself and keeps them on the phone. Give no medical advice.",
  };
}
const AT_WORK = "desk | feet (a job on their feet) | school | home; leave out if not said", AT_WAY = "train | bus | car | walk | bike | none; leave out if not said";
const TOO_OLD = { ok: false, error: "link_too_old", say_to_your_person: "This LOWiSPIKE link is too old. Please tap the button in the Kitchen again and give me the new one." };
const TAKEN = { ok: false, error: "already_in_the_app", say_to_your_person: "These meals are already in LOWiSPIKE. To tell more, tap the button in the Kitchen again and give me the new link." };
async function assistant(req: Request, token: string, act: string): Promise<Response> {
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: OPEN });
  if (req.method !== "GET" && req.method !== "POST") return new Response(null, { status: 405, headers: { ...OPEN, Allow: "GET, POST, OPTIONS" } });
  const hash = await sha256(token), url = URL0 + "/functions/v1/eat-in/" + token, bot = /slackbot|twitterbot|whatsapp|telegrambot|discordbot|linkedinbot|skypeuripreview|facebookexternalhit/i.test(req.headers.get("user-agent") || "");
  try {
    const st = await call("eat_in_see", { p_hash: hash, p_real: !bot }) as Row | null;
    if (!st) { const k = bot ? null : await call("kitchen_key", { p_hash: hash }) as Row | null; return k && k.kind === "bring" ? await bring(req, hash, url, k, act) : say(404, TOO_OLD); } if (st.state === "done") return say(409, TAKEN); if (st.over === true) return say(429, { ok: false, error: "opened_too_often", ...TOO_OLD });
    if (!act) return say(200, doc(String(st.lang), url));
    let raw = ""; if (req.method === "POST") { if (Number(req.headers.get("content-length") || 0) > MAX) return say(413, { ok: false, error: "too_long", try: "At most 30 meals with short names." }); raw = await req.text(); } else raw = new URL(req.url).searchParams.get("data") || "";
    if (raw.length > MAX) return say(413, { ok: false, error: "too_long", try: "At most 30 meals with short names." });
    let j: Row = {}; try { const v = JSON.parse(raw); j = Array.isArray(v) ? { meals: v } : v && typeof v === "object" ? v as Row : {}; } catch (_e) { return say(400, { ok: false, error: "not_json", try: "Send JSON like example on " + url }); }
    const h = cleanHeard(j); delete h.care; delete h.blood;
    if (!(h.meals as unknown[]).length) return say(400, { ok: false, error: "no_meals", try: "Each meal needs name, k, slot, week (more than 0), kcal, carbs, eur, min. See example on " + url });
    const put = await call("eat_in_put", { p_hash: hash, p_heard: h });
    return put === "ok" ? say(200, { ok: true, meals: (h.meals as unknown[]).length, tell_your_person: "# \u2705 All good!\nGo back to LOWiSPIKE. Your meals are in the Kitchen.", on_a_call: "Do not hang up. Guide them through the Kitchen now.", then_guide_them: stay(String(st.lang)) }) : put === "done" ? say(409, TAKEN) : put === "bad" ? say(413, { ok: false, error: "too_long", try: "At most 30 meals with short names." }) : say(404, TOO_OLD);
  } catch (_e) { return say(503, { ok: false, error: "try_again", try: "Do the same once more in a minute." }); }
}

Deno.serve(async (req) => {
  const seg = new URL(req.url).pathname.split("/").filter(Boolean), i = seg.lastIndexOf("eat-in"), rest = i < 0 ? seg : seg.slice(i + 1);
  if (rest.length) return TOKEN.test(rest[0]) && (rest.length === 1 || rest.length === 2 && rest[1] === "done") ? await assistant(req, rest[0], rest[1] || "") : say(404, TOO_OLD);
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: cors(req) });
  if (req.method !== "POST") return out(req, 405, { error: "method" });
  let b: Row = {}; try { b = await req.json(); } catch (_e) { return out(req, 400, { error: "bad_request" }); }
  if (/^key_(meals|bring)$/.test(String(b?.action || ""))) { try { return await helper(b); } catch (_e) { return say(503, { ok: false, error: "busy" }); } }
  if (GIFT.test(String(b?.action || ""))) { const u = await userId(req); if (!u) return out(req, 401, { error: "sign_in" }); try { return await gift(req, b, u); } catch (_e) { return out(req, 503, { error: "busy" }); } }
  const hash = String(b?.hash || ""); if (!HASH.test(hash) || !/^(open|get|done)$/.test(String(b.action))) return out(req, 400, { error: "bad_request" });
  const uid = await userId(req); if (!uid) return out(req, 401, { error: "sign_in" });
  try {
    if (b.action === "open") { const r = await call("eat_in_open", { p_uid: uid, p_hash: hash, p_lang: String(b.lang || "en").slice(0, 2) }); return r === "ok" ? out(req, 200, { ok: true }) : out(req, r === "limit" ? 429 : 400, { error: r === "limit" ? "limit" : "bad_request" }); }
    if (b.action === "get") return out(req, 200, { ok: true, ...(await call("eat_in_get", { p_uid: uid, p_hash: hash }) as Row) });
    return out(req, 200, { ok: true, wiped: (await call("eat_in_done", { p_uid: uid, p_hash: hash })) === true });
  } catch (_e) { return out(req, 503, { error: "busy" }); }
});
