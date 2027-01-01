/* LOWiSPIKE phone notifications: a meal idea from someone else (20 Dec 2026). Pure rules, no I/O; index.ts action "ideas" (run by the
   5-minute cron) does the rest. The owner, 20 Dec 2026: "I want someone to enter my app and within a month get healthier ... Fyp sends you
   notifications of what someone shared to give you ideas."
   - only to people who allowed phone notifications (a saved subscription, switched on, signed in) and kept the switch "Meal ideas from
     others" on (pillar i; a phone that never sent the switch counts as on, a phone that had turned "For You" off counts as off, lis-push.js);
   - AT MOST ONE a day per person (n1_idea_log: one row per person and local day, claimed before anything is sent);
   - it IS the day's one reminder: it goes out only when no reminder (fastDone, close, d, a, b) went to that phone today, and on a day it
     went out no reminder follows (logic.ts decide, pillars.ts decidePillar). Energy, races and follow pushes are people, not reminders;
   - never at night: 21:00 to 08:00 local is always off, and the person's own quiet hours on top; only around a meal (11:00 to 13:30,
     17:00 to 19:30 local), never while the app is open on that phone (last 10 minutes);
   - which meal: never their own, never someone they blocked or who blocked them, never a removed or bot account; first people they follow
     or have in their tree with a LOWiSCORE of 80 % or more, then those people's meals of 50 % or more, then anyone's of 80 % or more.
     Nothing under 50 %. A meal they already got as a follow push or an idea is not sent again;
   - the companion's voice: the title is the companion's name, the line says who made what and its LOWiSCORE, and a tap opens that meal
     page in the app (q "meal:<message id>", lis-push.js). No "!", no guilt, no health claims: the percent is the same LOWiSCORE estimate
     the app shows (lowi-ampel.js), recomputed here from what the post stores. */
import { lang, local, quiet, type Nudge } from "./logic.ts";
import { cname, hash, safeName, sentToday, type PRow } from "./pillars.ts";

export const IDEA_NIGHT_FROM = 21, IDEA_NIGHT_TO = 8;
export const IDEA_WINDOWS: [number, number][] = [[11, 13.5], [17, 19.5]];
export const IDEA_FRESH_H = 24;          /* a meal older than this is no idea any more */
export const IDEA_MIN_CLOSE = 50, IDEA_MIN_ANY = 80;
/* the reminders the idea shares its one-a-day budget with (energy "e…", Nibblo "nb-…", races "race-…" are not reminders) */
export const REMINDERS = ["fastDone", "close", "d", "a", "b"];
export const IDEA_ID = "i";

/* ---------- the switch and the moment ---------- */
export function ideaOn(r: PRow) {
  if (r.enabled === false) return false;
  const p = r.pillars;
  if (!p || typeof p !== "object") return true;   /* allowed notifications before the switch existed: on (the owner, 20 Dec 2026) */
  return (p as Record<string, unknown>).i !== false;
}
export function reminderToday(r: PRow, day: string) { return sentToday(r, day).some(x => REMINDERS.indexOf(x) >= 0); }
export function ideaToday(r: PRow, day: string) { return sentToday(r, day).indexOf(IDEA_ID) >= 0; }
export function inWindow(h: number) { return IDEA_WINDOWS.some(([a, b]) => h >= a && h < b); }
/* may this phone get the day's idea right now? */
export function ideaOpen(r: PRow, now: number) {
  if (!ideaOn(r)) return false;
  const L = local(now, r.tz, r.tzo);
  if (quiet(L.h, IDEA_NIGHT_FROM, IDEA_NIGHT_TO)) return false;
  const qs = Number.isFinite(r.qs as number) ? (r.qs as number) : 22, qe = Number.isFinite(r.qe as number) ? (r.qe as number) : 7;
  if (quiet(L.h, qs, qe)) return false;
  if (!inWindow(L.h)) return false;
  if (r.seen && now - (r.seen as number) < 10 * 6e4) return false;
  if (reminderToday(r, L.day) || ideaToday(r, L.day)) return false;
  return true;
}

/* ---------- a Community meal post, read the way the app reads it (community-chat-core.js meal) ---------- */
const MEAL_RE = /(^|\s)\u{1F37D}\uFE0F? (https:\/\/vnfwmifmsfecascwaody\.supabase\.co\/storage\/v1\/object\/public\/media\/([A-Za-z0-9_-]{6,64})\/meal-[A-Za-z0-9_-]{4,80}\.(?:jpe?g|webp|png))#l=(low|mid|high)&n=([A-Za-z0-9%._~!*'()-]{1,400})(?=\s|$)/u;
function dish(v: string) { let s = ""; try { s = decodeURIComponent(String(v || "")); } catch (_e) { s = ""; } return s.replace(/[\u0000-\u001f\u007f]/g, " ").replace(/\s+/g, " ").trim().slice(0, 80); }
export function mealOf(body: unknown, uid?: string): { lvl: string; name: string } | null {
  const m = MEAL_RE.exec(String(body || "")); if (!m || (uid && m[3] !== uid)) return null;
  const name = dish(m[5]); return name ? { lvl: m[4], name } : null;
}

/* ---------- the LOWiSCORE, the same numbers as lowi-ampel.js pct() on meal-detail-core.js clean() (tests compare them) ---------- */
const CAP: Record<string, number> = { kcal: 6000, protein: 400, carbs: 800, sugar: 600, fiber: 200, fat: 500 };
const KEYS = ["kcal", "carbs", "protein", "fiber", "sugar", "fat"];
const VERD = ["JA", "SELTEN", "NEIN"], SHARE: Record<string, number> = { JA: 1, SELTEN: 0.5, NEIN: 0 };
const BANDS: Record<string, [number, number]> = { low: [80, 100], mid: [50, 79], high: [10, 49] }, OLD: Record<string, number> = { low: 90, mid: 65, high: 30 };
const LOAD: Record<string, [number, number]> = { low: [0, 20], mid: [20, 40], high: [40, 80] };
const REFINED = /(white rice|\brice\b|\breis\b|arroz|bread|brot|\bpan\b|toast|bagel|baguette|pasta|spaghetti|noodle|nudel|fideo|potato|kartoffel|patata|pommes|fries|pizza|cake|kuchen|pastel|cookie|keks|galleta|donut|croissant|pastry|cereal|cornflakes|candy|dessert|pancake|waffle|tortilla|couscous|fufu|ugali|cassava|yuca|maniok|ice cream|helado|\beis\b)/i;
const num = (v: unknown, max: number) => { const n = typeof v === "string" ? parseFloat(v) : v; return typeof n === "number" && isFinite(n) && n > 0 ? Math.min(max, Math.round(n * 10) / 10) : 0; };
const str = (v: unknown, n: number) => String(v == null ? "" : v).replace(/[\u0000-\u001f\u007f<>]/g, " ").replace(/\s+/g, " ").trim().slice(0, n);
type Md = { items: { name: string; portion?: string; v?: string }[]; total: Record<string, number> | null; drink: boolean; verdict: string; lvl: string };
function cleanMd(d: unknown): Md | null {
  if (!d || typeof d !== "object" || Array.isArray(d)) return null;
  const o = d as Record<string, unknown>;
  const items = (Array.isArray(o.items) ? o.items : []).map(x => {
    if (!x || typeof x !== "object") return null; const y = x as Record<string, unknown>;
    const n = str(y.name, 60); if (!n) return null;
    const it: { name: string; portion?: string; v?: string } = { name: n }; const p = str(y.portion, 40); if (p) it.portion = p; if (VERD.indexOf(y.v as string) >= 0) it.v = y.v as string; return it;
  }).filter(Boolean).slice(0, 8) as Md["items"];
  let total: Record<string, number> | null = null;
  if (o.total && typeof o.total === "object") { const t = o.total as Record<string, unknown>; const x: Record<string, number> = {}; for (const k of KEYS) { const n = k === "kcal" ? Math.round(num(t[k], CAP.kcal)) : num(t[k], CAP[k]); if (n > 0) x[k] = n; } if (Object.keys(x).length) total = x; }
  const lv = o.lvl === "medium" ? "mid" : String(o.lvl || "");
  if (!str(o.name, 100) && !items.length && !total && !BANDS[lv]) return null;   /* clean() keeps nothing of such a detail */
  return { items, total, drink: o.drink === true, verdict: VERD.indexOf(o.verdict as string) >= 0 ? o.verdict as string : "", lvl: BANDS[lv] ? lv : "" };
}
function bsScore(total: Record<string, number>, items: { name: string; portion?: string }[]) {
  const carbs = num(total.carbs, CAP.carbs), fiber = num(total.fiber, CAP.fiber), sugar = num(total.sugar, CAP.sugar), protein = num(total.protein, CAP.protein), fat = num(total.fat, CAP.fat);
  const names = items.map(d => (d.name || "") + " " + (d.portion || "")).join(" ");
  const net = Math.max(0, carbs - fiber);
  const load = net * (REFINED.test(names) ? 1 : 0.8) + 0.3 * Math.min(sugar, net);
  const damp = Math.min(load * 0.4, protein * 0.4 + fat * 0.1 + fiber * 0.8);
  return Math.round(load - damp);
}
export function scorePct(meal: unknown, lvlIn: string): number | null {
  if (meal && typeof meal === "object" && (meal as { snack?: unknown }).snack === true) return null;   // 1 Jan 2027: one plain food is a snack, no percent and no meal idea
  const md = cleanMd(meal);
  const lv0 = lvlIn === "medium" ? "mid" : String(lvlIn || ""), lvl = BANDS[lv0] ? lv0 : md ? md.lvl : "";
  if (!lvl) return null;
  if (md && md.drink) return BANDS.high[0];
  const band = BANDS[lvl];
  let plate: number | null = null;
  if (md) { const vs = md.items.map(x => x.v ? SHARE[x.v] : undefined).filter(v => v != null) as number[]; plate = vs.length ? vs.reduce((a, b) => a + b, 0) / vs.length : md.verdict ? SHARE[md.verdict] : null; }
  const score = md && md.total ? bsScore(md.total, md.items) : null;
  const load = score == null ? null : Math.max(0, Math.min(1, 1 - (score - LOAD[lvl][0]) / (LOAD[lvl][1] - LOAD[lvl][0])));
  if (plate == null && load == null) return OLD[lvl];
  const pos = plate != null && load != null ? (plate + load) / 2 : plate != null ? plate : (load as number);
  let p = Math.round(band[0] + pos * (band[1] - band[0]));
  if (plate != null && plate < 1) p = Math.min(p, 99);
  return p;
}

/* ---------- which meal for whom ---------- */
export type Cand = { id: string; from: string; who: string; name: string; pct: number; at: number; test?: boolean };
export type Post = { id: string; user_id: string; who?: string | null; body: string; meal?: unknown; created_at: string; test?: boolean | null };
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
/* a fresh, scored Community meal post, or null */
export function cand(p: Post, now: number): Cand | null {
  if (!p || !UUID.test(String(p.user_id || "")) || !/^[A-Za-z0-9_-]{4,64}$/.test(String(p.id || ""))) return null;
  const at = Date.parse(p.created_at); if (!isFinite(at) || now - at > IDEA_FRESH_H * 36e5 || at - now > 5 * 6e4) return null;
  const ml = mealOf(p.body, p.user_id); if (!ml) return null;
  const pct = scorePct(p.meal, ml.lvl); if (pct == null || pct < IDEA_MIN_CLOSE) return null;
  return { id: String(p.id), from: p.user_id, who: safeName(p.who, 24), name: ml.name, pct, at, test: !!p.test };
}
/* the best meal for one person, or null. close: people they follow or have in their tree; blocked: blocked either way;
   had: message ids they already got (follow push or idea); test: a test account (test accounts' meals only reach test accounts) */
export function pickIdea(cands: Cand[], me: string, o: { close?: Set<string>; blocked?: Set<string>; had?: Set<string>; test?: boolean }) {
  const close = o.close || new Set(), blocked = o.blocked || new Set(), had = o.had || new Set();
  const tier = (c: Cand) => { const k = close.has(c.from); return k && c.pct >= IDEA_MIN_ANY ? 0 : k && c.pct >= IDEA_MIN_CLOSE ? 1 : c.pct >= IDEA_MIN_ANY ? 2 : 9; };
  const ok = (cands || []).filter(c => c && c.from !== me && !blocked.has(c.from) && !had.has(c.id) && (!c.test || o.test) && tier(c) < 9);
  ok.sort((a, b) => tier(a) - tier(b) || b.at - a.at || b.pct - a.pct);
  return ok[0] || null;
}

/* ---------- the words: the companion's voice, short, who and what, one easy action ---------- */
export const IW: Record<string, string[]> = {
  en: ["{n} made {a} {p} {f}. Want the idea?", "{n} shared {a} {p} {f}. Fancy it today?"],
  de: ["{n} teilt: {f}, {p}. Lust auf die Idee?", "{n} hat {f} gemacht, {p}. Magst du die Idee?"],
  es: ["{n} compartió: {f}, {p}. ¿Te apetece la idea?", "{n} hizo {f}, {p}. ¿Te animas hoy?"],
};
const SOMEONE: Record<string, string> = { en: "Someone", de: "Jemand", es: "Alguien" };
/* the percent exactly as the app writes it (lowi-ampel.js text: a narrow no-break space before the sign) */
export const pctText = (p: number) => Math.round(p) + "\u202f%";
function lowerFirst(s: string) { return s.length > 1 && /[A-ZÄÖÜ]/.test(s[0]) && /[a-zäöüß ]/.test(s[1]) ? s[0].toLowerCase() + s.slice(1) : s; }
export function ideaNudge(r: PRow, c: Cand, day: string): Nudge {
  const l = lang(r), arr = IW[l] || IW.en, i = hash(String(r.uid || r.endpoint) + day) % arr.length;
  const n = safeName(c.who, 24) || SOMEONE[l], f = safeName(l === "en" ? lowerFirst(c.name) : c.name, 48);
  const a = String(Math.round(c.pct)).charAt(0) === "8" && Math.round(c.pct) < 90 ? "an" : "a";   /* "an 86 %", "a 92 %" */
  const body = arr[i].split("{n}").join(n).split("{a}").join(a).split("{p}").join(pctText(c.pct)).split("{f}").join(f);
  return { id: IDEA_ID, title: cname(r), body, q: "meal:" + c.id, ttl: 2 * 3600, tpl: "i" + i, ref: c.id };
}
