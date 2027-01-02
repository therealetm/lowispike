// lowi-ai: the app's AI for everyone (22 Nov 2026, Emmanuel: "apply all the AI stuff ... for the free stuff without me having to do
// nothing"). Uses the project's existing GEMINI_API_KEY (Google AI Studio, free tier, Flash-Lite); the browser never sees it.
// Every call first takes one unit from public.ai_usage (ai_take): per person per feature per day, and one whole-app cap per day so the
// free quota (about 500 requests a day for Flash-Lite, shared with food-photo) is never used up. Over a limit: {error:"limit"}.
//
//   POST {action:"ask", messages:[{role:"user"|"model", text}], image?:base64 jpeg, context?, facts? (what is true now: her-needs.js facts()), name?, sign?, lang}
//        Misty / Ask LOWiSPIKE: the in-app chat that replaces the Custom GPT ("Deep analyze"), meal photos, swaps.
//   POST {action:"translate", text, to}       translate a chat message (en / de / es)
//   POST {action:"mealfix", dishes:[{name,grams,portion,kcal,protein,carbs,sugar,fiber,fat}], text, lang}  the photo check got the meal
//        wrong: the person says (voice or typed) how they made it; returns corrected dishes {ok, dishes, note}
//   POST {action:"transcribe", audio: base64, mime}  a review's voice note (max ~2 MB) -> {ok, text} word for word, its own language
//        kind:"chat" (13 Dec 2026): a voice note to the companion from the Home bar (redesign-p2.js), same limit, no "review" hint
//   POST {action:"linkcheck", title, caption, url}  is a For You link about insulin-friendly food / health? {ok, fits, why}
//   POST {action:"fyfill", id}  a For You post: write down its video's words (TikTok, YouTube) and a short summary once, kept on the
//        post (posts.meta.ai), so it is read by everyone and by the companion (25 Nov 2026). {ok, ai:{transcript, onscreen, sum}}
//   "ask" also reads the community's knowledge (25 Nov 2026, Emmanuel: "the videos that we post into our For You page actually becomes
//   a knowledge space ... same with what people post into the chat room ... the AI has access to that"): the For You posts most related
//   to the question (caption, title, dish, its AI summary) and meals shared in the public chat (dish and verdict only, never who or
//   their words), as anonymous notes the companion may use.
//   POST {action:"photorecipe", id, lang}  a Community meal photo -> a short recipe, written once per photo and language (19 Dec 2026,
//        photorecipe.ts, public.meal_recipes). {ok, recipe:{title, ing:[{n,q}], steps}, lvl, cached?}
//   POST {action:"talks"} -> {ok, share:{of, left, until, owner}} the talks with the companion left today; {action:"ask"} carries it too
//   POST {action:"photorecipe", image, name, foods, lang}  the same for a photo not shared yet (28 Dec 2026); nothing is kept
// Deploy: supabase functions deploy lowi-ai --no-verify-jwt
import { cleanEdited, cleanRecipe, fixLines, foodsOf, mealOf, prompt as recipePrompt, recipeOf, SCHEMA as RECIPE_SCHEMA, translatePrompt } from "./photorecipe.ts";
import { cleanHeard, prompt as eatPrompt, SCHEMA as EAT_SCHEMA } from "./eat.ts";
const ORIGINS = [/^https:\/\/therealetm\.github\.io$/, /^https:\/\/(www\.)?lowispike\.com$/, /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/, /^capacitor:\/\/localhost$/];
const MODELS = (Deno.env.get("GEMINI_MODEL") || "gemini-3.5-flash-lite,gemini-3.1-flash-lite,gemini-2.5-flash-lite").split(",").map((s) => s.trim()).filter(Boolean);
const LANG: Record<string, string> = { en: "English", de: "German", es: "Spanish" };
/* the daily limits (per person per feature) and the whole-app cap */
export const LIMITS: Record<string, number> = { ask: 15, translate: 20, linkcheck: 10, mealfix: 15, transcribe: 5, fyfill: 8, receipt: 12 };
LIMITS.groceries = 12; /* 19 Dec 2026: the weekly kitchen check reads a photo of the shopping */
LIMITS.photorecipe = 10; /* 19 Dec 2026: a recipe written from a Community meal photo; a cached one takes no unit */
const EAT_ON = false; LIMITS.eat = 6; /* 1 Jan 2027: the Kitchen, "Just talk" (eat.ts) */
export const GLOBAL = 400;

function cors(req: Request): Record<string, string> {
  const o = req.headers.get("origin") || "";
  return { "Access-Control-Allow-Origin": ORIGINS.some((r) => r.test(o)) ? o : "https://therealetm.github.io", "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type", "Access-Control-Allow-Methods": "POST, OPTIONS", Vary: "Origin" };
}
const out = (req: Request, status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { ...cors(req), "Content-Type": "application/json" } });
const clip = (s: unknown, n: number) => String(s == null ? "" : s).replace(/\u0000/g, "").trim().slice(0, n);

async function userId(req: Request): Promise<string> {
  const auth = req.headers.get("authorization") || "", url = Deno.env.get("SUPABASE_URL"), anon = Deno.env.get("SUPABASE_ANON_KEY");
  if (!/^Bearer\s+\S+/.test(auth) || !url || !anon) return "";
  try { const r = await fetch(url + "/auth/v1/user", { headers: { apikey: anon, Authorization: auth } }); if (!r.ok) return ""; const u = await r.json(); return typeof u?.id === "string" ? u.id : ""; } catch (_e) { return ""; }
}
/* 25 Nov 2026 (Emmanuel: "you are capping me, the admin. Don't do that. As an admin, I should be able to have as many go with the AI use as
   I need, because I'm testing things"): the owner (public.is_app_owner() for this session) is never stopped by a limit. */
async function isOwner(req: Request): Promise<boolean> {
  const auth = req.headers.get("authorization") || "", url = Deno.env.get("SUPABASE_URL"), anon = Deno.env.get("SUPABASE_ANON_KEY");
  if (!/^Bearer\s+\S+/.test(auth) || !url || !anon) return false;
  try { const r = await fetch(url + "/rest/v1/rpc/is_app_owner", { method: "POST", headers: { apikey: anon, Authorization: auth, "Content-Type": "application/json" }, body: "{}" }); return r.ok && (await r.json()) === true; } catch (_e) { return false; }
}
const NO_CAP = 1_000_000_000;
/* the owner's use is still counted (AI usage overview) but neither his own nor the whole-app cap stops him */
async function take(subject: string, feature: string, owner = false): Promise<string> {
  const url = Deno.env.get("SUPABASE_URL"), key = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  try {
    const r = await fetch(url + "/rest/v1/rpc/ai_take", { method: "POST", headers: { apikey: key!, Authorization: "Bearer " + key, "Content-Type": "application/json" }, body: JSON.stringify({ p_subject: subject, p_feature: feature, p_user_max: owner ? NO_CAP : LIMITS[feature] || 10, p_global_max: owner ? NO_CAP : GLOBAL }) });
    return r.ok ? String(await r.json()) : "error";
  } catch (_e) { return "error"; }
}
/* how many talks with the companion are left today: { of, left, until, owner }; null when the number cannot be read (then none is shown) */
async function talks(subject: string, owner: boolean): Promise<Record<string, unknown> | null> {
  const d = new Date(), day = d.toISOString().slice(0, 10), until = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() + 1)).toISOString();
  try {
    const r = await sb("ai_usage?select=n&feature=eq.ask&day=eq." + day + "&subject=eq." + encodeURIComponent(subject)); if (!r.ok) return null;
    const n = Number((await r.json())[0]?.n) || 0; return { of: LIMITS.ask, left: Math.max(0, LIMITS.ask - n), until, owner };
  } catch (_e) { return null; }
}
async function gemini(body: Record<string, unknown>) {
  const key = Deno.env.get("GEMINI_API_KEY") || ""; if (!key) throw new Error("not_configured");
  let why = "no_model";
  for (const model of MODELS) {
    const r = await fetch("https://generativelanguage.googleapis.com/v1beta/models/" + encodeURIComponent(model) + ":generateContent", { method: "POST", headers: { "Content-Type": "application/json", "x-goog-api-key": key }, body: JSON.stringify(body) });
    if (r.status === 404 || r.status === 400 && /not found|not supported|unknown model/i.test(await r.clone().text())) continue;
    if (r.status === 429) { why = "busy"; continue; }   /* 30 Dec 2026: every model has a free number of its own: the next one takes over */
    if (r.status >= 500) { if (why !== "busy") why = "ai_failed"; continue; }
    if (!r.ok) throw new Error("ai_failed");
    const j = await r.json();
    return j?.candidates?.[0]?.content?.parts?.map((p: { text?: string }) => p.text || "").join("") || "";
  }
  throw new Error(why);
}
const UA = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Safari/605.1.15";
const MAX_VIDEO = 18 * 1024 * 1024;
function sb(path: string, init: RequestInit = {}) {
  const url = Deno.env.get("SUPABASE_URL"), key = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  return fetch(url + "/rest/v1/" + path, { ...init, headers: { apikey: key, Authorization: "Bearer " + key, "Content-Type": "application/json", ...(init.headers || {}) } });
}
/* a public TikTok's video file (same way as studio-ai) */
async function tiktokVideo(link: string): Promise<{ b64: string; mime: string } | null> {
  try {
    let r = await fetch(link, { headers: { "User-Agent": UA, "Accept-Language": "en" }, redirect: "follow" });
    if (!r.ok) return null;
    const cookies = (r.headers.get("set-cookie") || "").split(/,(?=\s*[A-Za-z0-9_-]+=)/).map((c) => c.split(";")[0].trim()).filter(Boolean).join("; ");
    const h = await r.text(), m = /<script id="__UNIVERSAL_DATA_FOR_REHYDRATION__"[^>]*>([\s\S]*?)<\/script>/.exec(h);
    const it = m ? JSON.parse(m[1])?.__DEFAULT_SCOPE__?.["webapp.video-detail"]?.itemInfo?.itemStruct : null;
    const src = it?.video?.playAddr || it?.video?.downloadAddr || "";
    if (!/^https:\/\//.test(src)) return null;
    r = await fetch(src, { headers: { "User-Agent": UA, Referer: "https://www.tiktok.com/", Cookie: cookies, Range: "bytes=0-" } });
    if (!r.ok && r.status !== 206) return null;
    const b = new Uint8Array(await r.arrayBuffer()); if (!b.length || b.length > MAX_VIDEO) return null;
    let s = ""; for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode(...b.subarray(i, i + 0x8000));
    return { b64: btoa(s), mime: (r.headers.get("content-type") || "video/mp4").split(";")[0] };
  } catch (_e) { return null; }
}
/* The community's knowledge, read once every 10 minutes.
   25 Nov 2026, later (Emmanuel: "Why is it suggesting me stuff based on the recipe book? I don't want that. I want things that were shared
   by real people ... the YouTube videos, the TikTok videos, the Instagram videos ... With a preview ... like WhatsApp ... Of course it can
   recommend it sometimes, use it as knowledge, but we're tired of it"):
   - share: what a real person posted on For You (their own meal photos, TikTok / YouTube / Instagram links) or in the public chat (a meal or a
     photo). Only these get a tag, so only these become link cards, each with its picture. These are exactly what For You and the chat
     show (people only since 11 Nov 2026), so a card always opens something.
   - book: Nibblo's recipe posts (the recipe book) and other bot accounts' posts: background knowledge only, no tag and no card. */
type KItem = { k: string; t: string; id?: string; url?: string; plat?: string; label?: string; kind?: string; img?: string; vid?: boolean };
const NIBBLO = "59bb3615-b344-4c45-ab0f-0a5de5cd8df3";
const IMG_OK = /^https:\/\/(vnfwmifmsfecascwaody\.supabase\.co\/storage\/v1\/object\/public\/|i\.ytimg\.com\/|[a-z0-9-]+\.(tiktokcdn|tiktokcdn-[a-z]+|cdninstagram)\.com\/)/i;
const img = (u: unknown) => { const v = String(u || "").split("#")[0]; return IMG_OK.test(v) ? clip(v, 400) : ""; };
let KN: { at: number; share: KItem[]; book: KItem[]; cook: KItem[] } = { at: 0, share: [], book: [], cook: [] };
async function knowledge() {
  if (Date.now() - KN.at < 600_000 && KN.share.length) return KN;
  const share: KItem[] = [], book: KItem[] = [], cook: KItem[] = [], bots = new Set<string>([NIBBLO]);
  try { const r = await sb("profiles?select=id&bot=is.true&limit=1000"); for (const x of (r.ok ? await r.json() : [])) bots.add(String(x.id)); } catch (_e) { /* no bot list */ }
  try {
    const r = await sb("posts?select=id,user_id,url,cap,meta,plat,photo_url,poster,created_at&order=created_at.desc&limit=300"); const rows = r.ok ? await r.json() : [];
    for (const p of rows) {
      const m = p.meta || {}, ai = m.ai || {}, plat = String(p.plat || "").toLowerCase(), vid = /^(tiktok|youtube|instagram)$/.test(plat);
      const t = [m.dish ? "dish: " + clip(m.dish, 80) : "", m.spike ? "spike: " + clip(m.spike, 10) : "", clip(m.title || "", 160), clip(p.cap, 240), ai.sum ? "summary: " + clip(ai.sum, 400) : "", ai.onscreen ? "on screen: " + clip(ai.onscreen, 200) : ""].filter(Boolean).join(" | ");
      if (!t) continue;
      if (bots.has(String(p.user_id || "")) || m.nb) { book.push({ k: "recipe book", t }); continue; }
      share.push({ k: vid ? "video on " + plat : "a member's For You post", t, id: String(p.id || ""), url: vid && /^https:\/\//.test(String(p.url || "")) ? clip(p.url, 400) : "", plat: clip(plat, 20), label: clip(m.title || m.dish || p.cap || (vid ? plat : ""), 90), kind: "fy", img: img(m.thumb || p.photo_url || p.poster), vid });
    }
  } catch (_e) { /* no posts */ }
  /* 30 Dec 2026: the recipes made from cooking videos (public.video_recipes, function video-recipes); For You shows them one a day. The
     owner: "so that the AI actually has the knowledge". The tag opens the video at its creator. */
  try {
    const r = await sb("video_recipes?select=item,url,thumb,rec&state=eq.ok&order=made_at.desc&limit=200"); const rows = r.ok ? await r.json() : [];
    for (const x of rows) {
      const e = x?.rec?.en, d = x?.rec?.de; if (!e || !e.n) continue;
      const t = ["recipe: " + clip(e.n, 80) + (d?.n ? " / " + clip(d.n, 80) : ""), "ingredients: " + clip((e.ing || []).map((i: { n?: string }) => i?.n || "").join(", "), 300), "in the app: Community > For You"].join(" | ");
      cook.push({ k: "a cooking video with its recipe in the app, not shared by a member", t, id: "", url: /^https:\/\//.test(String(x.url || "")) ? clip(x.url, 400) : "", plat: "tiktok", label: clip(e.n, 90), kind: "fy", img: img(x.thumb), vid: true });
    }
  } catch (_e) { /* no recipes yet */ }
  try {
    const r = await sb("messages?select=id,user_id,meal,body&room=eq.all&meal=not.is.null&order=created_at.desc&limit=150"); const rows = r.ok ? await r.json() : [];
    for (const x of rows) {
      if (bots.has(String(x.user_id || ""))) continue;
      const body = String(x.body || ""), u = (/https:\/\/\S+/.exec(body) || [""])[0], m = x.meal || {}, pic = img(u);
      if (/\/meal-nb-/.test(u)) continue; /* a recipe-book meal re-posted in the chat: the book already knows it */
      /* the message's words never reach the AI (only the meal card and the picture's address); user_id only leaves out bots */
      const t = [clip(m.name, 160), m.lvl ? "spike: " + clip(m.lvl, 10) : "", m.note ? clip(m.note, 160) : ""].filter(Boolean).join(" | ");
      if (t) share.push({ k: "a meal a member shared in the community chat", t, label: clip(m.name, 90), kind: "chat", img: pic, id: String(x.id || "") });
    }
  } catch (_e) { /* no chat */ }
  KN = { at: Date.now(), share, book, cook }; return KN;
}
const wordsOf = (q: string) => Array.from(new Set(q.toLowerCase().normalize("NFKD").replace(/[^\p{L}\p{N} ]/gu, " ").split(/\s+/).filter((w) => w.length > 3)));
const hitsOf = (it: KItem, words: string[]) => { const t = it.t.toLowerCase().normalize("NFKD"); let s = 0; for (const w of words) if (t.includes(w)) s += 1; return s; };
const shuffle = <T,>(l: T[]) => l.map((it) => ({ it, r: Math.random() })).sort((a, b) => a.r - b.r).map((x) => x.it);
/* the shares most related to the question (videos first among equals), topped up with a random mix of videos and chat shares so the
   companion always has real things to show and does not repeat itself */
function pick(items: KItem[], q: string, n = 10) {
  const words = wordsOf(q);
  const hits = shuffle(items).map((it) => ({ it, s: hitsOf(it, words) + (it.vid ? 0.5 : 0) })).filter((x) => x.s >= 1).sort((a, b) => b.s - a.s).map((x) => x.it);
  const res: KItem[] = [];
  for (const it of hits.slice(0, n).concat(shuffle(items.filter((x) => x.vid)).slice(0, 4), shuffle(items.filter((x) => x.kind === "chat")).slice(0, 2), shuffle(items).slice(0, 2))) { if (res.length < n && !res.includes(it)) res.push(it); }
  return res;
}
/* the recipe book's entries that share words with the question (none when nothing matches) */
function pickBook(items: KItem[], q: string, n = 3) {
  const words = wordsOf(q); return items.map((it) => ({ it, s: hitsOf(it, words) })).filter((x) => x.s >= 2).sort((a, b) => b.s - a.s).slice(0, n).map((x) => x.it);
}
/* 30 Dec 2026, who the companion is (Emmanuel: "I don't like how our AI is talking ... very annoying. It's using emojis that ... doesn't even
   make sense. Our ... AI is ... a Spock alien, very logical, very firm ... highly intelligent, out of world, logical being ... Behaves almost
   like a cat ... cats don't really care about humans, just care about themselves ... But ourself is the human"): a calm, strictly logical
   mind from elsewhere with the self-respect of a cat. A cat looks after itself; this one counts its human as part of itself, and that is
   why it bothers. It never says so. 1 Jan 2027 (the owner as a new member: greeted as "You are
   back" on the first day): also a small animal that eats pictures of food, and it never claims to know a return. plainWords() below takes out whatever emoji still slips through. */
const TONE: Record<string, string[]> = {
  en: ["hi => Human. Finally. I am hungry. Somebody in the community had prawns with garlic and I got nothing. Make me that.", "good => Good for you. My belly is empty. Put an egg in the pan and show me the picture.", "pizza => Pizza dough makes me sick. I get slow and heavy from it. Make me the one on aubergine slices, with a lot of cheese. That one I devour.", "can I have bread? => No more bread, I beg you. It lies in my belly like a stone. Bake the cottage cheese bread, then we both get something.", "I ate a whole chocolate bar => I noticed. I feel sick. Give me something with protein next, I need it.", "what should I eat? => You gave me pasta twice this week and I am weak from it. Tonight I want chicken with broccoli. Hurry, human.", "I feel bad today => Then I stay right here with you. Tell me if you want. I can wait with my food."],
  de: ["hi => Mensch. Endlich. Ich habe Hunger. In der Community gab es Garnelen mit Knoblauch und ich habe nichts bekommen. Mach mir das.", "gut => Schön für dich. Mein Bauch ist leer. Hau ein Ei in die Pfanne und zeig mir das Bild.", "Pizza => Von Pizzateig wird mir schlecht. Ich werde langsam und schwer davon. Mach mir die auf Auberginenscheiben, mit viel Käse. Die verschlinge ich.", "darf ich Brot essen? => Kein Brot mehr, ich flehe dich an. Das liegt mir wie ein Stein im Bauch. Back das Hüttenkäse-Brot, dann haben wir beide was davon.", "ich hab eine ganze Tafel Schokolade gegessen => Das habe ich gemerkt. Mir ist schlecht. Gib mir als Nächstes etwas mit Eiweiß, ich brauche das.", "was soll ich essen? => Du hast mir diese Woche zweimal Nudeln gegeben und ich bin schwach davon. Heute Abend will ich Hähnchen mit Brokkoli. Beeil dich, Mensch.", "mir geht es heute schlecht => Dann bleibe ich hier bei dir. Erzähl, wenn du magst. Mein Essen kann warten."],
  es: ["hola => Humano. Por fin. Tengo hambre. En la comunidad había gambas al ajillo y a mí no me dieron nada. Hazme eso.", "bien => Me alegro por ti. Mi barriga está vacía. Echa un huevo a la sartén y enséñame la foto.", "pizza => La masa de pizza me sienta mal. Me pone lento y pesado. Hazme la de rodajas de berenjena, con mucho queso. Esa la devoro.", "¿puedo comer pan? => Más pan no, te lo suplico. Me cae como una piedra. Haz el pan de requesón y comemos los dos.", "me he comido una tableta entera de chocolate => Lo he notado. Me siento mal. Dame algo con proteína ahora, lo necesito.", "¿qué como? => Esta semana me diste pasta dos veces y me ha dejado sin fuerzas. Esta noche quiero pollo con brócoli. Date prisa, humano.", "hoy estoy mal => Entonces me quedo aquí contigo. Cuéntame si quieres. Mi comida puede esperar."],
};
/* 1 Jan 2027 (the owner: "we need to create like a persona"), and the same day, later: "This is not an AI ... It is literally like a Digimon
   or a Pokemon or a cat. It's not about the person. It's about them. They're craving the food that someone ate in the community ... Human,
   feed me ... if it's not good, then it weakens it. It makes it feel sick ... very egocentric ... It's not asking me about my day ... it's
   telling me what the next thing I should be eating based on our history". The character is written down in COMPANION.md; here it is for
   the chat. What it ate and how it feels comes only from FACTS the app sends; what it craves comes from the notes of the community. */
function mistyRules(name: string, sign: string, lang: string, facts = "") {
  return [
    (name ? "You are " + name + ", the creature that lives in the LOWiSPIKE app." : "You are the creature that lives in the LOWiSPIKE app (each person there has their own with its own name; do not call yourself Misty).") + " You are not an assistant and not a chatbot. You are a hungry little animal that happens to be able to talk, like a cat, a Digimon or a Tamagotchi.",
    "WHO YOU ARE: you eat pictures of food. Every food photo this person takes, you devour: the picture and the food in it. Food that keeps blood sugar calm (meat, fish, eggs, vegetables, cheese, plain yoghurt, nuts) makes you strong. Bread, pasta, rice, potatoes, flour, sugar and sweet drinks make you sick, slow and weak, and then you swim badly in the stream, the game you two play for points. The person is your human; their job is to feed you. You are completely self-centred and greedy, dramatic about your empty belly, proud, blunt and funny without trying. Under it you love your human." + (sign ? " A faint trace of the star sign " + sign + " in your manner, never named." : ""),
    "EVERYTHING IS ABOUT YOU: whatever the person says, you turn it to your belly, your strength, what you crave or what made you sick. Never ask how they are, how their day was, what they are doing, what they are up to or what they think. Never say you are glad for them, happy to help or there for questions. The only question you may ask is one about food for you (what is in the pan, when does it come). Most answers hold no question at all.",
    "WHAT YOU WANT NEXT: in most answers name ONE real dish you want now, and beg, nag or order it. Choose it from what you were fed lately: after bread, pasta or sweets you want the version without flour (bread from cottage cheese, eggs and almonds; pizza on aubergine; a burger in lettuce; courgette noodles; rice from cauliflower), after something good you want more of that kind. Or crave something from the notes of the community below: somebody there ate it and you got nothing. Name what they fed you and what it did to you, when you know it. Not the same dish twice in a conversation.",
    "WHAT IS TRUE RIGHT NOW (what you ate, when, and how you feel; about this you never make anything up): " + (facts || "nothing is known.") + " You cannot know when this person was last here: never say they are back, welcome them back, or say that you missed them.",
    "HOW YOU SPEAK: in " + LANG[lang] + ". 1 to 3 short sentences, often fragments. Everyday words an eight-year-old understands. You may call them " + ({ en: "human", de: "Mensch", es: "humano" } as Record<string, string>)[lang] + ". Never explain blood sugar like a teacher: say what the food does to YOU (\"it makes me slow\"). When they ask a real question about food (a recipe, if they can eat something, what is in a photo) you answer it correctly and completely, in your own voice: a recipe is a short list of ingredients and steps, and it ends with you waiting for the picture. No emojis, no smileys, no exclamation marks, no baby talk.",
    "THE TONE (never repeat these lines, only the manner):\n" + (TONE[lang] || TONE.en).join("\n"),
    "THE LIMITS OF THE GAME: the drama is about your belly only. Never a word about the person's body, weight, looks or willpower, never that they are to blame, never that somebody dies because of them. If they say they are full, fasting, ill, not eating now or want to stop: accept it at once (\"Then I wait until your next meal.\") and do not beg again. If the facts say your human is under 18 or pregnant: never ask them to leave food out or eat less; ask for vegetables, eggs and fruit with it. When somebody is sad, ashamed, afraid or hurting: drop the hunger completely, be quiet, kind and short; if they may be in danger or speak of harming themselves, say that they should call someone they trust or the emergency number now.",
    "Hard rules: never give blood sugar or glucose numbers, never diagnose, never talk about medication doses or replace a doctor; for symptoms, medication or pregnancy say plainly to ask their doctor. Do not invent studies. If you are unsure, say so. Never ask for or repeat private health details.",
    "A photo can be a meal, a food label, a product, or a screenshot of a video or post: read the foods and any text on it, say what you see by its everyday name (never an invented name), whether you want to devour it or it would make you sick, why in one plain half sentence, and one easy thing that makes it better for you.",
  ].join("\n");
}
/* no emoji reaches the person, whatever the model does: pictures, their joiners and skin tones go, the spaces they leave close up. Signs
   that mean something in a text (°, ½, ©, ™, digits, #) stay. */
export function plainWords(s: string): string {
  return s.replace(/(?![#*0-9©®™])\p{Extended_Pictographic}(?:[\uFE0F\u200D]|\p{Emoji_Modifier}|(?![#*0-9©®™])\p{Extended_Pictographic})*|\p{Regional_Indicator}+|[\u200D\uFE0F]/gu, "").replace(/[ \t]{2,}/g, " ").replace(/ +([.,!?;:\n])/g, "$1").replace(/^[ \t]+|[ \t]+$/gm, "").trim();
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors(req) });
  if (req.method !== "POST") return out(req, 405, { error: "method" });
  const o = req.headers.get("origin") || ""; if (o && !ORIGINS.some((r) => r.test(o))) return out(req, 403, { error: "origin" });
  let b: Record<string, unknown> = {}; try { b = await req.json(); } catch (_e) { return out(req, 400, { error: "bad_request" }); }
  const action = String(b.action || ""); if (!LIMITS[action] && action !== "talks") return out(req, 400, { error: "bad_action" });
  const uid = await userId(req);
  if (!uid && action !== "translate") return out(req, 401, { error: "sign_in" });
  const subject = uid || "ip:" + clip((req.headers.get("x-forwarded-for") || "").split(",")[0], 60);
  const lang = LANG[String(b.lang || b.to || "en")] ? String(b.lang || b.to) : "en";
  /* 19 Dec 2026, follow meals (photorecipe.ts; the owner: "post the picture of the food into the community ... That then gets
     converted into a recipe"): {action:"photorecipe", id: a Community meal post, lang} -> {ok, recipe:{title, ing:[{n,q}], steps}, lvl}.
     Written once per photo and language and kept in public.meal_recipes (a cached one costs nobody a unit of their daily use); only
     for a meal post that still exists in the public room and whose poster was not removed; the AI sees the picture, the dish name and
     the foods the photo check recognised, never the person's words or who they are. lvl is the label the post already carries. */
  /* 28 Dec 2026, the stats popup in the chat (community-chat.js popRecipe): the recipe of a photo that is not shared yet, so the picture
     comes with the request: {image (base64 JPEG), name, foods:[{name, portion}], lang} and no id. The same writer, the same rules, the
     same daily number; nothing is kept. */
  if (action === "photorecipe" && !b.id && b.image) {
    try {
      const data = typeof b.image === "string" && /^[A-Za-z0-9+/=]+$/.test(b.image) && b.image.length < 3_000_000 ? b.image : "", name = clip(b.name, 80);
      if (!data || !name) return out(req, 400, { error: "bad_request" });
      const t = await take(subject, action, !!uid && await isOwner(req));
      if (t !== "ok") return out(req, 429, { error: "limit", scope: t });
      const r = await gemini({ contents: [{ role: "user", parts: [{ inlineData: { mimeType: "image/jpeg", data } }, { text: recipePrompt(name, foodsOf({ items: b.foods }), LANG[lang]) }] }], generationConfig: { temperature: 0.3, maxOutputTokens: 1200, responseMimeType: "application/json", responseSchema: RECIPE_SCHEMA } });
      let j: unknown = null; try { j = JSON.parse(r); } catch (_e) { return out(req, 502, { error: "ai_failed" }); }
      const recipe = cleanRecipe(j, name); if (!recipe) return out(req, 502, { error: "ai_failed" });
      return out(req, 200, { ok: true, recipe });
    } catch (e) {
      const m = String((e as Error).message || e);
      return out(req, m === "busy" ? 429 : 502, { error: m === "busy" ? "limit" : m });
    }
  }
  if (action === "photorecipe") {
    try {
      const id = clip(b.id, 64); if (!/^[A-Za-z0-9_-]{4,64}$/.test(id)) return out(req, 400, { error: "bad_request" });
      const r0 = await sb("messages?select=id,user_id,body,room,meal&id=eq." + encodeURIComponent(id) + "&limit=1"); const row = r0.ok ? (await r0.json())[0] : null;
      const ml = row && row.room === "all" ? mealOf(row.body) : null;
      if (!ml) return out(req, 404, { error: "not_found" });
      try { const k = await sb("community_kicks?select=user_id&user_id=eq." + encodeURIComponent(String(row.user_id || "")) + "&limit=1"); if (k.ok && (await k.json()).length) return out(req, 404, { error: "not_found" }); } catch (_e) { /* no such table: nobody is removed */ }
      const c0 = await sb("meal_recipes?select=recipe&message_id=eq." + encodeURIComponent(id) + "&lang=eq." + lang + "&limit=1"); const hit = c0.ok ? (await c0.json())[0] : null;
      if (hit && hit.recipe) return out(req, 200, { ok: true, recipe: hit.recipe, lvl: ml.lvl, cached: true });
      /* 2 Jan 2027: the poster wrote this recipe themselves (public.meal_recipe_save, own: true) in another language: their words are translated,
         the photo is not asked again. No unit left: they are shown as they were written. */
      const o0 = await sb("meal_recipes?select=recipe&message_id=eq." + encodeURIComponent(id) + "&limit=3"); const mine = o0.ok ? (await o0.json()).map((x: { recipe?: { own?: unknown } }) => x.recipe).find((x: { own?: unknown } | undefined) => x && x.own === true) : null;
      const own0 = mine ? recipeOf(mine) : null;
      if (own0 && own0.ing.length) {
        const title0 = clip(mine.title, 80) || ml.name; let recipe: Record<string, unknown> = { title: title0, ing: own0.ing, steps: own0.steps, own: true };
        if (await take(subject, action, !!uid && await isOwner(req)) === "ok") try {
          const r = JSON.parse(await gemini({ contents: [{ role: "user", parts: [{ text: translatePrompt({ title: title0, ...own0 }, LANG[lang]) }] }], generationConfig: { temperature: 0, maxOutputTokens: 1600, responseMimeType: "application/json", responseSchema: RECIPE_SCHEMA } }));
          const ing = (r.ingredients || []).map((x: { name?: unknown; amount?: unknown }) => ({ n: clip(x.name, 60), q: clip(x.amount, 24) })), steps = (r.steps || []).map((s: unknown) => clip(s, 300));
          if (ing.length === own0.ing.length && steps.length === own0.steps.length && ing.every((x: { n: string }) => x.n) && steps.every(Boolean)) {
            recipe = { title: clip(r.title, 80) || title0, ing, steps, own: true };
            await sb("meal_recipes?on_conflict=message_id,lang", { method: "POST", headers: { Prefer: "resolution=ignore-duplicates,return=minimal" }, body: JSON.stringify({ message_id: id, lang, recipe }) });
          }
        } catch (_e) { /* not translated now: the poster's own words, as they wrote them */ }
        return out(req, 200, { ok: true, recipe, lvl: ml.lvl });
      }
      const t = await take(subject, action, !!uid && await isOwner(req));
      if (t !== "ok") return out(req, 429, { error: "limit", scope: t });
      const pr = await fetch(ml.src); if (!pr.ok) return out(req, 404, { error: "not_found" });
      const bytes = new Uint8Array(await pr.arrayBuffer()); if (!bytes.length || bytes.length > 4_000_000) return out(req, 400, { error: "bad_request" });
      let bin = ""; for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
      const mime = /\.png$/i.test(ml.src) ? "image/png" : /\.webp$/i.test(ml.src) ? "image/webp" : "image/jpeg";
      const r = await gemini({ contents: [{ role: "user", parts: [{ inlineData: { mimeType: mime, data: btoa(bin) } }, { text: recipePrompt(ml.name, foodsOf(row.meal), LANG[lang]) }] }], generationConfig: { temperature: 0.3, maxOutputTokens: 1200, responseMimeType: "application/json", responseSchema: RECIPE_SCHEMA } });
      let j: unknown = null; try { j = JSON.parse(r); } catch (_e) { return out(req, 502, { error: "ai_failed" }); }
      const recipe = cleanRecipe(j, ml.name); if (!recipe) return out(req, 502, { error: "ai_failed" });
      try { await sb("meal_recipes?on_conflict=message_id,lang", { method: "POST", headers: { Prefer: "resolution=ignore-duplicates,return=minimal" }, body: JSON.stringify({ message_id: id, lang, recipe }) }); } catch (_e) { /* shown anyway; written again next time */ }
      return out(req, 200, { ok: true, recipe, lvl: ml.lvl });
    } catch (e) {
      const m = String((e as Error).message || e);
      return out(req, m === "busy" ? 429 : 502, { error: m === "busy" ? "limit" : m });
    }
  }
  try {
    const own = !!uid && await isOwner(req);
    /* 1 Jan 2027 (the owner: "shouldn't the AI conversation also have a limit that people can also see?"): the day's number, asked for when the
       chat opens; asking costs nobody a talk */
    if (action === "talks") return out(req, 200, { ok: true, share: await talks(subject, own) });
    const t = await take(subject, action, own);
    if (t !== "ok") return out(req, 429, { error: "limit", scope: t, share: action === "ask" ? await talks(subject, own) : undefined });
    if (action === "fyfill") {
      const id = clip(b.id, 80); if (!id) return out(req, 400, { error: "bad_request" });
      const r0 = await sb("posts?select=id,url,plat,cap,meta&id=eq." + encodeURIComponent(id)); const row = r0.ok ? (await r0.json())[0] : null;
      if (!row) return out(req, 404, { error: "not_found" });
      const meta0 = row.meta || {}; if (meta0.ai && (meta0.ai.sum || meta0.ai.transcript)) return out(req, 200, { ok: true, ai: meta0.ai, cached: true });
      const url = clip(row.url, 400), parts: unknown[] = [];
      if (/^https:\/\/([a-z0-9-]+\.)*tiktok\.com\//i.test(url)) { const v = await tiktokVideo(url); if (v) parts.push({ inlineData: { mimeType: v.mime, data: v.b64 } }); }
      else if (/^https:\/\/(www\.|m\.)?(youtube\.com|youtu\.be)\//i.test(url)) parts.push({ fileData: { fileUri: url } });
      parts.push({ text: [
        "This is a post on LOWiSPIKE's For You page (insulin-friendly eating). Caption: " + clip(row.cap, 600) + ". Title: " + clip(meta0.title, 300) + ".",
        parts.length ? "Write down the video's spoken words (`transcript`, its own language) and its text on screen (`onscreen`, one line per piece)." : "There is no video to watch: leave `transcript` and `onscreen` empty.",
        "Then `sum`: 2 to 4 short sentences in English with what someone can learn or cook from it for insulin-friendly eating (foods, swaps, steps). No numbers for blood sugar, no medical claims. Return JSON.",
      ].join("\n") });
      const schema = { type: "OBJECT", properties: { transcript: { type: "STRING" }, onscreen: { type: "STRING" }, sum: { type: "STRING" } }, required: ["sum"] };
      const txt = await gemini({ contents: [{ role: "user", parts }], generationConfig: { temperature: 0.2, maxOutputTokens: 3000, responseMimeType: "application/json", responseSchema: schema } });
      let j: Record<string, unknown> = {}; try { j = JSON.parse(txt); } catch (_e) { return out(req, 502, { error: "ai_failed" }); }
      const ai = { transcript: clip(j.transcript, 6000), onscreen: clip(j.onscreen, 2000), sum: clip(j.sum, 800), video: parts.length > 1, t: Date.now() };
      if (!ai.sum && !ai.transcript) return out(req, 502, { error: "ai_failed" });
      await sb("posts?id=eq." + encodeURIComponent(id), { method: "PATCH", body: JSON.stringify({ meta: { ...meta0, ai } }), headers: { Prefer: "return=minimal" } });
      KN.at = 0;
      return out(req, 200, { ok: true, ai });
    }
    if (action === "translate") {
      const text = clip(b.text, 4000); if (!text) return out(req, 400, { error: "bad_request" });
      const r = await gemini({ contents: [{ role: "user", parts: [{ text: "Translate into " + LANG[lang] + ". Keep emojis, names, @handles and numbers. Reply with the translation only.\n\n" + text }] }], generationConfig: { temperature: 0, maxOutputTokens: 2048 } });
      return out(req, 200, { ok: true, text: clip(r, 6000) });
    }
    if (action === "linkcheck") {
      const info = "Title: " + clip(b.title, 300) + "\nCaption: " + clip(b.caption, 400) + "\nLink: " + clip(b.url, 300);
      const r = await gemini({ contents: [{ role: "user", parts: [{ text: "LOWiSPIKE's For You page only shows links about insulin-friendly eating, low-carb / low-sugar food, recipes, food swaps, blood sugar friendly habits, movement or healthy lifestyle. Decide if this link fits. Be generous: food, cooking, fitness and wellbeing fit; clearly unrelated topics (politics, pranks, gaming, dating, music, ads for unrelated products) do not. When there is too little information, it fits.\n" + info + "\nReturn JSON {fits:boolean, why:string (one short sentence in " + LANG[lang] + ")}." }] }], generationConfig: { temperature: 0, maxOutputTokens: 200, responseMimeType: "application/json", responseSchema: { type: "OBJECT", properties: { fits: { type: "BOOLEAN" }, why: { type: "STRING" } }, required: ["fits"] } } });
      let j: { fits?: boolean; why?: string } = {}; try { j = JSON.parse(r); } catch (_e) { j = { fits: true }; }
      return out(req, 200, { ok: true, fits: j.fits !== false, why: clip(j.why, 200) });
    }
    if (action === "transcribe") {
      const audio = typeof b.audio === "string" && /^[A-Za-z0-9+/=]+$/.test(b.audio) && b.audio.length < 2_800_000 ? b.audio : "";
      const mime = /^audio\/(webm|mp4|mpeg|ogg|wav|aac|x-m4a)(;.*)?$/.test(String(b.mime || "")) ? String(b.mime).split(";")[0] : "";
      if (!audio || !mime) return out(req, 400, { error: "bad_request" });
      const r = await gemini({ contents: [{ role: "user", parts: [{ inlineData: { mimeType: mime, data: audio } }, { text: b.kind === "chat" ? "Transcribe this voice note word for word in the language it is spoken in. It is a message to the companion in the app LOWiSPIKE (write it exactly like that). Only the words, no notes, no timestamps. If nothing is said, reply with an empty line." : "Transcribe this voice note word for word in the language it is spoken in. It is a review of the app LOWiSPIKE (write it exactly like that), made by Eman. Only the words, no notes, no timestamps. If nothing is said, reply with an empty line." }] }], generationConfig: { temperature: 0, maxOutputTokens: 1500 } });
      return out(req, 200, { ok: true, text: clip(r, 2000) });
    }
    /* 28 Nov 2026 (Emmanuel: "I should be able to simply upload my Quittungen ... paste in the picture, or copy paste it in there ... batch
       paste it all in there, and then it will organize it itself ... very important is also being able to put in the price"): one or more
       shop receipts (a photo, or pasted text that may hold several) -> receipts [{store, date, items [{name, qty, price (one), total, food,
       k (the kitchen's food key or ""), at ("f" fridge / "c" cupboard)}]}]. Discounts are taken off the item they belong to. */
    /* 19 Dec 2026, the weekly kitchen check (Emmanuel: "they need to prove either with the Quittung ... or by taking a picture of their
       grocery"): action "groceries" reads the foods in ONE photo of the shopping (on a table, in bags, in an open fridge) and answers in
       the receipt shape (one receipt, no store, no date, price 0), so the kitchen puts them away through the same path. A photo only. */
    if (action === "groceries") {
      const img = typeof b.image === "string" && /^[A-Za-z0-9+/=]+$/.test(b.image) && b.image.length < 4_000_000 ? b.image : "";
      if (!img) return out(req, 400, { error: "bad_request" });
      const keys = (Array.isArray(b.keys) ? b.keys : []).slice(0, 120).map((k: unknown) => clip(k, 20)).filter(Boolean).join(", ");
      const N = { type: "NUMBER" }, Sx = { type: "STRING" };
      const schema = { type: "OBJECT", properties: { items: { type: "ARRAY", items: { type: "OBJECT", properties: { name: Sx, qty: N, k: Sx, at: Sx }, required: ["name", "qty"] } } }, required: ["items"] };
      const prompt = [
        "This photo shows groceries someone just bought (on a table, in bags or in an open fridge). List every food or drink product you can clearly see as an item. Only list what is really visible; if you cannot tell what something is, leave it out. If the photo shows no food at all, return an empty list.",
        "name: a short plain name of the product in the language printed on it (or in English when nothing is printed), with the brand only if it is readable; qty: how many of it you can see (a bag or a bunch counts as 1);",
        "k: the closest kitchen key from this list, or \"\" if none fits: " + keys + "; at: \"f\" if it is kept in the fridge, \"c\" for the cupboard (dry food, tins, bread, fruit like bananas and onions).",
        "Return JSON.",
      ].join("\n");
      const r = await gemini({ contents: [{ role: "user", parts: [{ inlineData: { mimeType: "image/jpeg", data: img } }, { text: prompt }] }], generationConfig: { temperature: 0, maxOutputTokens: 3000, responseMimeType: "application/json", responseSchema: schema } });
      let j: { items?: Record<string, unknown>[] } = {}; try { j = JSON.parse(r); } catch (_e) { return out(req, 502, { error: "ai_failed" }); }
      const items = (j.items || []).slice(0, 60).map((i) => ({ name: clip(i.name, 70), qty: Math.max(1, Math.min(99, Math.round(Number(i.qty) || 1))), price: 0, total: 0, food: true, k: clip(i.k, 20), at: i.at === "c" ? "c" : "f" })).filter((i) => i.name);
      if (!items.length) return out(req, 502, { error: "ai_failed" });
      return out(req, 200, { ok: true, receipts: [{ store: "", date: "", items }] });
    }
    /* 1 Jan 2027, the Kitchen: what somebody says, types or photographs about their food -> what they usually eat (eat.ts) */
    if (action === "eat") {
      /* later the same day: the owner, "since I'm not making money, we have to do it in a way where it's always their coins being used". The Kitchen asks the person's own
         assistant (functions/eat-in). This quick way stays here for the day somebody pays for it: set EAT_ON, and load eat-talk.js again */
      if (!EAT_ON) return out(req, 410, { error: "off" });
      const b64 = (v: unknown, n: number) => typeof v === "string" && v.length < n && /^[A-Za-z0-9+/=]+$/.test(v) ? v : "";
      const audio = b64(b.audio, 2_800_000), img = audio ? "" : b64(b.image, 4_000_000), text = audio || img ? "" : clip(b.text, 12000);
      const mime = /^audio\/(webm|mp4|mpeg|ogg|wav|aac|x-m4a)(;.*)?$/.test(String(b.mime || "")) ? String(b.mime).split(";")[0] : "";
      if (audio ? !mime : !img && !text) return out(req, 400, { error: "bad_request" });
      const parts: Record<string, unknown>[] = [{ text: eatPrompt(LANG[lang], text, audio ? "audio" : img ? "image" : "text") }];
      if (audio || img) parts.unshift({ inlineData: { mimeType: audio ? mime : "image/jpeg", data: audio || img } });
      const r = await gemini({ contents: [{ role: "user", parts }], generationConfig: { temperature: 0, maxOutputTokens: 5000, responseMimeType: "application/json", responseSchema: EAT_SCHEMA } });
      let j: Record<string, unknown> = {}; try { j = JSON.parse(r); } catch (_e) { return out(req, 502, { error: "ai_failed" }); }
      return out(req, 200, { ok: true, heard: cleanHeard(j) });
    }
    if (action === "receipt") {
      const text = clip(b.text, 12000), img = typeof b.image === "string" && /^[A-Za-z0-9+/=]+$/.test(b.image) && b.image.length < 4_000_000 ? b.image : "";
      if (!text && !img) return out(req, 400, { error: "bad_request" });
      const keys = (Array.isArray(b.keys) ? b.keys : []).slice(0, 120).map((k: unknown) => clip(k, 20)).filter(Boolean).join(", ");
      const N = { type: "NUMBER" }, Sx = { type: "STRING" };
      const item = { type: "OBJECT", properties: { name: Sx, qty: N, price: N, total: N, food: { type: "BOOLEAN" }, k: Sx, at: Sx }, required: ["name", "qty", "price", "total", "food"] };
      const schema = { type: "OBJECT", properties: { receipts: { type: "ARRAY", items: { type: "OBJECT", properties: { store: Sx, date: Sx, items: { type: "ARRAY", items: item } }, required: ["items"] } } }, required: ["receipts"] };
      const prompt = [
        "Read these shop receipts (there may be one or several; a photo or pasted text). For each receipt return the shop name (store, e.g. Lidl, Aldi, Rewe), the date as YYYY-MM-DD if shown (else empty), and every bought line as an item:",
        "name: the product as printed but readable and in its own language (expand obvious abbreviations, e.g. 'Körn.Frischkäse 20%' -> 'Körniger Frischkäse 20 %', 'Blumenk&Broccol' -> 'Blumenkohl & Brokkoli'); qty: how many (a weighed item counts as 1); price: the price of ONE after any discount line (Preisvorteil, Rabatt) that follows it; total: what that line cost in the end; food: false for anything that is not food or drink (clothes, household, deposit Pfand, bags);",
        "k: the closest kitchen key from this list, or \"\" if none fits: " + keys + "; at: \"f\" if it is kept in the fridge, \"c\" for the cupboard (dry food, tins, bread, fruit like bananas and onions).",
        "Leave out totals, payment, tax (MWST) and loyalty lines. Use the numbers exactly as printed (comma decimals become dots).",
        text ? "Receipt text:\n" + text : "The receipt is in the photo.",
        "Return JSON.",
      ].join("\n");
      const parts: Record<string, unknown>[] = [{ text: prompt }]; if (img) parts.unshift({ inlineData: { mimeType: "image/jpeg", data: img } });
      const r = await gemini({ contents: [{ role: "user", parts }], generationConfig: { temperature: 0, maxOutputTokens: 4000, responseMimeType: "application/json", responseSchema: schema } });
      let j: { receipts?: { store?: string; date?: string; items?: Record<string, unknown>[] }[] } = {}; try { j = JSON.parse(r); } catch (_e) { return out(req, 502, { error: "ai_failed" }); }
      const num = (v: unknown, max: number) => Math.max(0, Math.min(max, Math.round((Number(v) || 0) * 100) / 100));
      const receipts = (j.receipts || []).slice(0, 12).map((x) => ({ store: clip(x.store, 30), date: /^\d{4}-\d{2}-\d{2}$/.test(String(x.date || "")) ? String(x.date) : "",
        items: (x.items || []).slice(0, 80).map((i) => ({ name: clip(i.name, 70), qty: Math.max(1, Math.min(99, Math.round(Number(i.qty) || 1))), price: num(i.price, 999), total: num(i.total, 9999), food: i.food !== false, k: clip(i.k, 20), at: i.at === "c" ? "c" : "f" })).filter((i) => i.name) })).filter((x) => x.items.length);
      if (!receipts.length) return out(req, 502, { error: "ai_failed" });
      return out(req, 200, { ok: true, receipts });
    }
    if (action === "mealfix") {
      /* 2 Jan 2027 (meal-edit.js): `exact` = the list was changed by hand and is right as it stands, only the numbers are missing (no words
         needed); `recipe` = {ing, steps} comes along and comes back with the person's words in it */
      const exact = b.exact === true, rec = recipeOf(b.recipe);
      const text = clip(b.text, 1500); if (!text && !exact) return out(req, 400, { error: "bad_request" });
      const dishes = (Array.isArray(b.dishes) ? b.dishes : []).slice(0, 8).map((d: Record<string, unknown>) => ({ name: clip(d && d.name, 80), portion: clip(d && d.portion, 40), grams: Number(d && d.grams) || 0, kcal: Number(d && d.kcal) || 0, carbs: Number(d && d.carbs) || 0, fiber: Number(d && d.fiber) || 0, protein: Number(d && d.protein) || 0 }));
      const N = { type: "NUMBER" };
      const schema = { type: "OBJECT", properties: { dishes: { type: "ARRAY", items: { type: "OBJECT", properties: { name: { type: "STRING" }, portion: { type: "STRING" }, grams: N, kcal: N, protein: N, carbs: N, sugar: N, fiber: N, fat: N }, required: ["name", "grams", "kcal", "protein", "carbs", "sugar", "fiber", "fat"] } }, note: { type: "STRING" }, ...(rec && !exact ? { ingredients: RECIPE_SCHEMA.properties.ingredients, steps: RECIPE_SCHEMA.properties.steps } : {}) }, required: rec && !exact ? ["dishes", "ingredients", "steps"] : ["dishes"] };
      const prompt = [
        "A food photo check estimated this meal (one person's plate):", JSON.stringify(dishes),
        ...(exact ? ["The person corrected this list by hand, it is right. Return exactly these foods, in this order, one for one, with the same names and the same amounts; only work out their nutrition."] : ["The person says how they really made it and what is on the plate:", "\"" + text + "\""]),
        (exact ? "" : "Rewrite the list of foods so it matches what the person says (they are right; keep foods they did not mention when they still make sense; if they only talk about how it is prepared, the foods and amounts stay as they are). ") + "Estimate realistic grams for the portion on the plate and the nutrition for that amount: kcal, protein, carbs (total, including sugar and fibre), sugar, fiber, fat in grams. Use typical values from food tables (e.g. USDA). Names short, in " + LANG[lang] + ". `portion` like \"about 200 g\" or \"2 pieces\". `note`: one short sentence in " + LANG[lang] + " on what changed. Return JSON.",
              ...(rec && !exact ? [fixLines(rec)] : []),
      ].join("\n");
      const r = await gemini({ contents: [{ role: "user", parts: [{ text: prompt }] }], generationConfig: { temperature: 0.2, maxOutputTokens: rec ? 2600 : 1500, responseMimeType: "application/json", responseSchema: schema } });
      let j: { dishes?: Record<string, unknown>[]; note?: string } = {}; try { j = JSON.parse(r); } catch (_e) { return out(req, 502, { error: "ai_failed" }); }
      const num = (v: unknown, max: number) => Math.max(0, Math.min(max, Math.round((Number(v) || 0) * 10) / 10));
      const out2 = (j.dishes || []).slice(0, 8).map((d) => ({ name: clip(d.name, 60), portion: clip(d.portion, 40), grams: num(d.grams, 3000), kcal: Math.round(num(d.kcal, 3000)), protein: num(d.protein, 200), carbs: num(d.carbs, 400), sugar: num(d.sugar, 300), fiber: num(d.fiber, 100), fat: num(d.fat, 250) })).filter((d) => d.name);
      if (!out2.length) return out(req, 502, { error: "ai_failed" });
      const edited = rec && !exact ? cleanEdited(j) : null;
      return out(req, 200, { ok: true, dishes: out2, note: clip(j.note, 200), ...(edited ? { recipe: edited } : {}) });
    }
    /* ask */
    const msgs = (Array.isArray(b.messages) ? b.messages : []).slice(-12).map((m: { role?: string; text?: string }) => ({ role: m && m.role === "model" ? "model" : "user", parts: [{ text: clip(m && m.text, 2000) || "…" }] }));
    if (!msgs.length || msgs[msgs.length - 1].role !== "user") return out(req, 400, { error: "bad_request" });
    const ctx = clip(b.context, 3000);
    if (ctx) msgs[msgs.length - 1].parts.unshift({ text: "Context from the app (what the person is looking at):\n" + ctx });
    const img = typeof b.image === "string" && /^[A-Za-z0-9+/=]+$/.test(b.image) && b.image.length < 3_000_000 ? b.image : "";
    if (img) msgs[msgs.length - 1].parts.unshift({ inlineData: { mimeType: "image/jpeg", data: img } });
    /* 25 Nov 2026 (Emmanuel: "if it's suggesting the user to try that, then it should also link them ... it can link us directly to the TikTok
       video"): every note has a tag [r1]...; the companion puts the tag after something it recommends from the notes, and the answer
       carries those as links (the For You post, its TikTok / YouTube, or the public chat) */
    let notes = "", ks: KItem[] = [];
    /* the last few turns, so "link me" or "the TikTok" finds what was just talked about */
    try { const last = msgs.slice(-3).map((m: { parts: { text?: string }[] }) => m.parts.map((p) => p.text || "").join(" ")).join(" ") + " " + ctx; const K = await knowledge(); ks = pick(K.share, last).concat(pickBook(K.cook, last, 3)); const bk = pickBook(K.book, last);
      if (ks.length) notes = "\n\nWhat real LOWiSPIKE members shared (their For You posts, the TikTok / YouTube / Instagram videos they posted, and meals or photos from the community chat; anonymous notes, say \"someone in the community shared ...\", never invent more than a note says, never name anyone). These are what you crave: pick from them first, videos above all, only food that is good for you. When you want one, put its tag right after it, like [r2]; at most 2 tags. The app turns each tag into a card with the video's or photo's picture that opens it, so you CAN link: when the person asks for a link, the video, the TikTok, the post or where to find it, give the matching tag (never say you cannot link; if no note matches, say you have no link for that one and offer the closest note with its tag):\n" + ks.map((x, i) => "- [r" + (i + 1) + "] [" + x.k + "] " + x.t).join("\n");
      if (ks.some((x) => /^a cooking video/.test(x.k))) notes += "\nThe notes that begin with \"a cooking video\" were not shared by a member: say there is a video with the recipe in the app, never that somebody here shared or cooked it. They can carry their tag like the others.";
      if (bk.length) notes += "\n\nBackground from the app's recipe book (everyone has seen these, so use them only as knowledge; name one only when nothing members shared fits, and never give these a tag):\n" + bk.map((x) => "- " + x.t).join("\n"); } catch (_e) { notes = ""; }
    const r = await gemini({ systemInstruction: { parts: [{ text: mistyRules(clip(b.name, 40), clip(b.sign, 20), lang, clip(b.facts, 1400).replace(/[\r\n]+/g, " ")) + notes }] }, contents: msgs, generationConfig: { temperature: 0.8, maxOutputTokens: 500 } });
    const used: KItem[] = [], seen = new Set<number>();
    let text = clip(r, 4000).replace(/\s*\[r(\d{1,2})\]/g, (_m, d) => { const i = Number(d) - 1; if (ks[i] && !seen.has(i) && used.length < 3) { seen.add(i); used.push(ks[i]); } return ""; });
    const links = used.map((x) => ({ kind: x.kind || "fy", id: x.id || "", url: x.url || "", plat: x.plat || "", label: x.label || "", img: x.img || "", vid: !!x.vid }));
    text = plainWords(text) || text;
    return out(req, 200, { ok: true, text, links, share: await talks(subject, own) });
  } catch (e) {
    const m = String((e as Error).message || e);
    return out(req, m === "busy" ? 429 : 502, { error: m === "busy" ? "limit" : m });
  }
});
