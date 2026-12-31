/* LOWiSPIKE phone notifications: the same meal was posted twice (31 Dec 2026, photo-penalty.js, public.photo_penalties). Pure rules, no
   I/O; index.ts penalties() does the rest, right after the owner's tap and from the 5-minute cron.
   - only to the person whose photo it is, only on phones with notifications on that kept the people pillar (c);
   - never in that phone's quiet hours: it then goes out at the next run that fits, for three days, and not at all once the photo is gone;
   - once per penalty (pushed_at is claimed first). Plain words: what, how much, how to get it back. No name of anybody else. */
import { lang, local, quiet, type Nudge } from "./logic.ts";
import { on, type PRow } from "./pillars.ts";

export const PENALTY_FRESH_H = 72;
export const PW: Record<string, [string, string]> = {
  en: ["Same meal posted twice", "Penalty: {n} XP off. Remove the photo and you get them back. One meal, one photo, please."],
  de: ["Dasselbe Essen zweimal gepostet", "Strafe: {n} XP weg. Lösch das Foto, dann bekommst du sie zurück. Ein Essen, ein Foto, bitte."],
  es: ["La misma comida dos veces", "Penalización: {n} XP menos. Borra la foto y los recuperas. Una comida, una foto, por favor."],
};
export function penaltyOpen(r: PRow, now: number) {
  if (r.enabled === false || !on(r, "c")) return false;
  const L = local(now, r.tz, r.tzo);
  const qs = Number.isFinite(r.qs as number) ? (r.qs as number) : 22, qe = Number.isFinite(r.qe as number) ? (r.qe as number) : 7;
  return !quiet(L.h, qs, qe);
}
export function penaltyNudge(r: PRow, amt: number): Nudge {
  const w = PW[lang(r)] || PW.en;
  return { id: "penalty", title: w[0], body: w[1].split("{n}").join(String(Math.max(1, Math.round(+amt || 100)))), q: "penalty", ttl: 24 * 3600 };
}
