/* LOWiSPIKE phone notifications: the owner filled in this person's Kitchen (1 Jan 2027, eat-gift.js, public.kitchen_gifts). Pure rules, no
   I/O; index.ts kitchens() does the rest, right after the owner's tap and from the 5-minute cron.
   - only to that person, only on phones with notifications on that kept the people pillar (c), never in that phone's quiet hours (it then
     goes out at the next run that fits, for three days), once per gift (pushed_at is claimed first), and not any more once they have it;
   - says what is in there. No food, no number, no name: a lock screen is not private. */
import { lang, local, quiet, type Nudge } from "./logic.ts";
import { on, type PRow } from "./pillars.ts";

export const KITCHEN_FRESH_H = 72;
export const KW: Record<string, [string, string, string]> = {
  en: ["Your Kitchen is filled in", "Your meals, the better versions and your shopping list are ready. Your before and after video is there too.", "Your meals, the better versions and your shopping list are ready. You can make your own before and after video there."],
  de: ["Deine Küche ist ausgefüllt", "Deine Mahlzeiten, die besseren Versionen und deine Einkaufsliste sind fertig. Dein Vorher-Nachher-Video ist auch da.", "Deine Mahlzeiten, die besseren Versionen und deine Einkaufsliste sind fertig. Dort kannst du auch dein eigenes Vorher-Nachher-Video machen."],
  es: ["Tu cocina está lista", "Tus comidas, sus versiones mejores y tu lista de la compra están listas. Tu vídeo del antes y el después también.", "Tus comidas, sus versiones mejores y tu lista de la compra están listas. Allí puedes hacer tu propio vídeo del antes y el después."],
};
export function kitchenOpen(r: PRow, now: number) {
  if (r.enabled === false || !on(r, "c")) return false;
  const L = local(now, r.tz, r.tzo);
  const qs = Number.isFinite(r.qs as number) ? (r.qs as number) : 22, qe = Number.isFinite(r.qe as number) ? (r.qe as number) : 7;
  return !quiet(L.h, qs, qe);
}
export function kitchenNudge(r: PRow, video: boolean): Nudge {
  const w = KW[lang(r)] || KW.en;
  return { id: "kitchen", title: w[0], body: w[video ? 1 : 2], q: "kitchen", ttl: 24 * 3600 };
}
