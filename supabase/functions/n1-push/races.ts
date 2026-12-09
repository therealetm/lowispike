/* 9 Dec 2026, race a friend (ride-race.js, TICKETS.md LS-RIDE-RACE-SERVER; first written as supabase/proposals/ride_races_push_20261209.ts).
   Called from the 5-minute cron. Each race that is on and whose start time came in the last 30 minutes is claimed once (pushed_at
   set by one update that only takes rows still open), then both riders' phones get one push in their own language: "It's time:
   your race with <name> is open." Quiet hours and the person's own switch (pillar "c", the same as energy) are respected; a race
   claimed in quiet hours is not pushed later (the app still shows it). Like energy, this is one person to another, so it is not
   part of the automatic nudges that AUTO_OFF stops. */
import { energyOpen, safeName, type PRow } from "./pillars.ts";
type Db = (path: string, init?: RequestInit) => Promise<any>;
type Send = (r: PRow, n: { id: string; title: string; body: string; q: string; ttl: number }, now: number, urgency?: string) => Promise<string>;
const WORDS: Record<string, (n: string) => { title: string; body: string }> = {
  en: (n) => ({ title: "Race time", body: "It's time: your race with " + n + " is open." }),
  de: (n) => ({ title: "Rennzeit", body: "Es ist so weit: dein Rennen mit " + n + " ist offen." }),
  es: (n) => ({ title: "Hora de la carrera", body: "Es la hora: tu carrera con " + n + " está abierta." }),
};
const UUID = /^[0-9a-f-]{36}$/i;
export async function races(db: Db, send: Send, T: string, now = Date.now()) {
  const due: { id: string; from_uid: string; to_uid: string }[] = (await db("/rest/v1/ride_races?select=id,from_uid,to_uid&status=eq.on&pushed_at=is.null&starts_at=lte." +
    new Date(now).toISOString() + "&starts_at=gte." + new Date(now - 30 * 60e3).toISOString() + "&limit=50")) || [];
  let sent = 0;
  for (const r of due) {
    if (![r.id, r.from_uid, r.to_uid].every((x) => UUID.test(String(x)))) continue;
    const got = await db("/rest/v1/ride_races?id=eq." + r.id + "&pushed_at=is.null", { method: "PATCH", headers: { Prefer: "return=representation" }, body: JSON.stringify({ pushed_at: new Date(now).toISOString() }) });
    if (!Array.isArray(got) || !got.length) continue;   /* another run took it */
    const prof: { id: string; name?: string }[] = (await db("/rest/v1/profiles?select=id,name&id=in.(" + r.from_uid + "," + r.to_uid + ")")) || [];
    const name = (id: string) => safeName((prof.find((p) => p.id === id) || {}).name, 24) || "?";
    for (const [me, other] of [[r.from_uid, r.to_uid], [r.to_uid, r.from_uid]]) {
      const rows: PRow[] = (await db(T + "?select=*&enabled=eq.true&uid=eq." + me + "&limit=10")) || [];
      for (const row of rows) {
        if (!energyOpen(row, now)) continue;
        const l = String((row as Record<string, unknown>).lang || "en").slice(0, 2), w = (WORDS[l] || WORDS.en)(name(other));
        try { if ((await send(row, { id: "race-" + r.id.slice(0, 8), title: w.title, body: w.body, q: "race", ttl: 3600 }, now, "high")) === "sent") sent++; } catch (_e) { /* next phone */ }
      }
    }
  }
  return { due: due.length, sent };
}
