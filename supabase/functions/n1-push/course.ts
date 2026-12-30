/* LOWiSPIKE phone notifications: a new mini course (30 Dec 2026, course.js). Pure rules, no I/O; index.ts courses() (the 5-minute cron) does
   the rest. The owner: "a course that was posted internally that lives on the For You page ... Send a notification, you know, and then people
   can go through it, like a mini advert."
   - only for a course the owner posted with "Send a notification" on, in its first three days, while it is still there;
   - only to phones with notifications on that kept the switch "Meal ideas from others" (pillar i), the one for things to look at on For You;
   - once per phone and course (public.course_told, claimed before anything is sent), never at night (21:00 to 08:00 local) and never in the
     person's own quiet hours, never while the app is open on that phone: it then goes out at the next run that fits;
   - says what it is and how long; a tap opens the course (q "course:<id>", lis-push.js). */
import { lang, local, quiet, type Nudge } from "./logic.ts";
import { IDEA_NIGHT_FROM, IDEA_NIGHT_TO, ideaOn } from "./idea.ts";
import type { PRow } from "./pillars.ts";

export const COURSE_FRESH_H = 72;
export type Course = { id: string; title?: Record<string, string> | null; items?: { s?: number }[] | null };

export function courseOpen(r: PRow, now: number) {
  if (!ideaOn(r)) return false;
  const L = local(now, r.tz, r.tzo);
  if (quiet(L.h, IDEA_NIGHT_FROM, IDEA_NIGHT_TO)) return false;
  const qs = Number.isFinite(r.qs as number) ? (r.qs as number) : 22, qe = Number.isFinite(r.qe as number) ? (r.qe as number) : 7;
  if (quiet(L.h, qs, qe)) return false;
  return !(r.seen && now - (r.seen as number) < 10 * 6e4);
}
export const CW: Record<string, [string, string, string]> = {
  en: ["New mini course", "{n} short videos on For You.", "One short video on For You."],
  de: ["Neuer Mini-Kurs", "{n} kurze Videos in „Für dich“.", "Ein kurzes Video in „Für dich“."],
  es: ["Nuevo minicurso", "{n} vídeos cortos en «Para ti».", "Un vídeo corto en «Para ti»."],
};
export function courseNudge(r: PRow, c: Course): Nudge | null {
  const l = lang(r), w = CW[l] || CW.en, t = c.title || {}, n = Array.isArray(c.items) ? c.items.length : 0;
  const title = String(t[l] || t.en || "").replace(/[\u0000-\u001f<>]/g, " ").replace(/\s+/g, " ").trim().slice(0, 80);
  if (!title || !n || !/^[0-9a-f-]{36}$/.test(String(c.id))) return null;
  return { id: "course", title: w[0], body: title + ". " + (n === 1 ? w[2] : w[1].split("{n}").join(String(n))), q: "course:" + c.id, ttl: 24 * 3600 };
}
