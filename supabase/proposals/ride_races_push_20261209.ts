/* 9 Dec 2026: moved into supabase/functions/n1-push/races.ts (deployed); this first draft is kept for history only. */
/* 9 Dec 2026, race a friend (ride-race.js). NOT DEPLOYED and not imported anywhere: the n1-push action "races" to add to
   supabase/functions/n1-push/index.ts with TICKETS.md LS-RIDE-RACE-SERVER, after supabase/proposals/ride_races_20261209.sql.
   Called by the 5-minute cron (x-n1-key). Each race that is on and whose start time has come is claimed once (pushed_at set in one
   update that only takes rows still open), then both riders' phones get one push in their own language: "It's time: your race with
   <name> is open." A tap opens the app on the race page (?race=open). Quiet hours and the person's own switch (pillar "c", the same
   one energy uses) are respected; a race claimed in quiet hours is not pushed later (the page still shows it in the app). */
type Db = (path: string, init?: RequestInit) => Promise<any>;
type Send = (row: Record<string, unknown>, data: unknown, now: number, urgency?: string) => Promise<string>;
const WORDS: Record<string, (n: string) => { title: string; body: string }> = {
  en: n => ({ title: "Race time", body: "It's time: your race with " + n + " is open." }),
  de: n => ({ title: "Rennzeit", body: "Es ist so weit: dein Rennen mit " + n + " ist offen." }),
  es: n => ({ title: "Hora de la carrera", body: "Es la hora: tu carrera con " + n + " está abierta." }),
};
export async function races(db: Db, send: Send, on: (r: any, k: string) => boolean, quiet: (r: any, now: number) => boolean, safeName: (s: unknown, n: number) => string, now = Date.now()) {
  const due: { id: string; from_uid: string; to_uid: string }[] = await db("/rest/v1/ride_races?select=id,from_uid,to_uid&status=eq.on&pushed_at=is.null&starts_at=lte." +
    new Date(now).toISOString() + "&starts_at=gte." + new Date(now - 30 * 60e3).toISOString() + "&limit=50");
  let sent = 0;
  for (const r of due) {
    const got = await db("/rest/v1/ride_races?id=eq." + r.id + "&pushed_at=is.null", { method: "PATCH", headers: { Prefer: "return=representation" }, body: JSON.stringify({ pushed_at: new Date(now).toISOString() }) });
    if (!Array.isArray(got) || !got.length) continue;   /* another run took it */
    const prof: { id: string; name?: string }[] = await db("/rest/v1/profiles?select=id,name&id=in.(" + r.from_uid + "," + r.to_uid + ")");
    const name = (id: string) => safeName((prof.find(p => p.id === id) || {}).name, 24) || "?";
    for (const [me, other] of [[r.from_uid, r.to_uid], [r.to_uid, r.from_uid]]) {
      const rows = await db("/rest/v1/n1_push?select=*&enabled=eq.true&uid=eq." + me + "&limit=10");
      for (const row of rows) {
        if (!on(row, "c") || quiet(row, now)) continue;
        const l = String(row.lang || "en").slice(0, 2), w = (WORDS[l] || WORDS.en)(name(other));
        if ((await send(row, { title: w.title, body: w.body, url: "./?race=open", tag: "race-" + r.id }, now, "high")) === "sent") sent++;
      }
    }
  }
  return { ok: true, due: due.length, sent };
}
