/* LOWiSPIKE phone notifications: someone you follow posted a meal (19 Dec 2026, follow-meals.js; the owner, 17 Dec 2026: "if you
   follow someone, you get a notification and see exactly what they cooked"). Pure rules, no I/O; index.ts action "follow" does the rest.
   - only to people who allowed notifications on that phone (a saved subscription, switched on) and kept the people pillar (c) on;
   - never at night: the same quiet hours the reminders use (qs / qe, 22 to 7 unless the person chose others). A post that lands at
     night is simply not announced: nothing is queued for the morning;
   - at most ONE per followed person in 24 hours and at most THREE in 24 hours in all, per follower;
   - not while the follower has the app open (seen in the last two minutes);
   - its own book (n1_follow_log): it neither counts against the companion's one reminder a day nor uses its voice. Plain words,
     no guilt: "<name> cooked something: see the recipe". */
import { lang, local, quiet, type Nudge } from "./logic.ts";
import { on, safeName, type PRow } from "./pillars.ts";

export const FOLLOW_PAIR = 1;        /* pushes per followed person in 24 h */
export const FOLLOW_CAP = 3;         /* pushes per follower in 24 h */
export const FOLLOW_FRESH_MIN = 30;  /* a post older than this is no longer announced */
const DAY = 864e5;
const MEAL = "\u{1F37D} ";

export const FW: Record<string, string> = {
  en: "{n} cooked something: see the recipe",
  de: "{n} hat etwas gekocht: sieh dir das Rezept an",
  es: "{n} cocinó algo: mira la receta",
};
/* a Community meal post: the body starts with the plate mark and a link (community-chat-core.js mealBody) */
export function isMealBody(body: unknown) { return typeof body === "string" && body.slice(0, MEAL.length) === MEAL && /^https:\/\/\S+#l=(low|mid|high)&n=\S+/.test(body.slice(MEAL.length)); }
/* may this phone get a follow push right now? */
export function followOpen(r: PRow, now: number) {
  if (r.enabled === false || !on(r, "c")) return false;
  const L = local(now, r.tz, r.tzo);
  const qs = Number.isFinite(r.qs as number) ? (r.qs as number) : 22, qe = Number.isFinite(r.qe as number) ? (r.qe as number) : 7;
  if (quiet(L.h, qs, qe)) return false;
  if (r.seen && now - (r.seen as number) < 2 * 6e4) return false;
  return true;
}
/* may this follower get one about this poster? log = this follower's rows of the last days [{from_uid, at (ms)}] */
export function followAllowed(log: { from_uid: string; at: number }[], from: string, now: number) {
  const recent = (log || []).filter(x => x && now - x.at < DAY && now - x.at >= 0);
  if (recent.length >= FOLLOW_CAP) return false;
  return recent.filter(x => x.from_uid === from).length < FOLLOW_PAIR;
}
export function followNudge(r: PRow, name: string): Nudge {
  const n = safeName(name, 24) || { en: "Someone you follow", de: "Jemand, dem du folgst", es: "Alguien a quien sigues" }[lang(r)];
  return { id: "fw" + Date.now().toString(36).slice(-4), title: "LOWiSPIKE", body: FW[lang(r)].split("{n}").join(n as string), q: "follow", ttl: 3 * 3600 };
}
