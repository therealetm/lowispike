/* LOWiSPIKE N1 part 2: phone notifications. One edge function, two callers:
   - the app (POST {a:"save"|"unsub"|"test", sub:{endpoint, keys:{p256dh, auth}}, st:{...}}) stores its push subscription
     and the little snapshot the nudges need (language, time zone, reminder settings, fast start + goal, quests open today,
     streak, last time the app was open). The push endpoint itself is the secret, no account needed.
   - pg_cron every 5 minutes (header x-n1-key) sends the timed nudges: morning hello, fast end with the clock time,
     evening streak saver, bedtime "close your day" (E1 part 2); quiet hours and how often respected. Gone subscriptions (404/410) are deleted.
   25 Oct 2026, four pillars (pillars.ts): the app may send its login token (tok) so a subscription belongs to an account,
   the companion name (cn) and which pillars are on; action "energy" lets a sender's phone ask for a push to the receiver's
   phones (also when the receiver is offline), checked against the sender's login and limited per pair; the morning and
   evening nudges are replaced by the companion (D), For You (A) and product (B) pushes.
   25 Oct 2026, Nibblo (nibblo.ts): action "nibblo" sends each fresh Nibblo meal post once (the database calls it the
   moment a meal is posted; cron runs it too as a fallback). "nbtest" (cron key) sends the newest one to one account only.
   19 Dec 2026, follow meals (follow.ts): action "follow" {id: message id} tells the followers of the person who just posted a
   meal, once per post (the database calls it; own caps, own book, never at night).
   20 Dec 2026, meal ideas (idea.ts): the 5-minute cron sends each person AT MOST ONE meal idea a day from what others shared (people they
   follow or have in their tree first, then LOWiSCORE 80 % and more), around a meal, never at night; it is the day's one reminder. */
import { after, decide, local, okEndpoint, push, type Row, words, lang } from "./logic.ts";
import { afterPillar, decidePillar, energyNow, energyNudge, energyOpen, on, safeName, type Ctx, type PRow } from "./pillars.ts";
import { decideNibblo, nbNudge, nbSlot, NB_FRESH_MIN, type NbPost } from "./nibblo.ts";
import { races } from "./races.ts";
import { followAllowed, followNudge, followOpen, FOLLOW_FRESH_MIN, isMealBody } from "./follow.ts";
import { penaltyNudge, penaltyOpen, PENALTY_FRESH_H } from "./penalty.ts";
import { KITCHEN_FRESH_H, kitchenNudge, kitchenOpen } from "./kitchen.ts";
import { courseNudge, courseOpen, COURSE_FRESH_H, type Course } from "./course.ts";
import { cand, ideaNudge, ideaOpen, pickIdea, IDEA_FRESH_H, type Cand, type Post } from "./idea.ts";

const URL0 = Deno.env.get("SUPABASE_URL")!, SRK = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const JWK = JSON.parse(Deno.env.get("N1_VAPID_JWK") || "{}"), PUB = Deno.env.get("N1_VAPID_PUB") || "", CRON = Deno.env.get("N1_CRON_KEY") || "";
const SUBJ = "https://therealetm.github.io/lowispike/";
const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "content-type, apikey, authorization, x-client-info", "Access-Control-Allow-Methods": "POST, OPTIONS" };
const J = (o: unknown, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { ...CORS, "Content-Type": "application/json" } });
const H = { apikey: SRK, Authorization: "Bearer " + SRK, "Content-Type": "application/json" };
const T = "/rest/v1/n1_push";
/* 23 Nov 2026 (Emmanuel: "disable any notification that people get. There are these annoying food notifications and daily checkup
   notification ... Nuke them"): the automatic pushes stop: Nibblo meal ideas and every timed nudge (morning, fast end, evening, bedtime,
   companion / For You / product). What one person sends another (energy gifts) still arrives. Set to false to bring them back. */
const AUTO_OFF = true;
/* 20 Dec 2026 (the owner: "Fyp sends you notifications of what someone shared to give you ideas"): the meal idea is the one automatic push
   that is back, on its own switch (pillar i), one a day at most, never at night. AUTO_OFF does not stop it; set this to false to stop it. */
const IDEAS_ON = true;

async function db(path: string, init: RequestInit = {}) {
  const r = await fetch(URL0 + path, { ...init, headers: { ...H, ...(init.headers || {}) } });
  const t = await r.text(); if (!r.ok) throw new Error("db " + r.status + " " + t.slice(0, 200));
  return t ? JSON.parse(t) : null;
}
const eq = (e: string) => "endpoint=eq." + encodeURIComponent(e);
const int = (v: unknown, a: number, b: number) => { const n = Math.round(Number(v)); return Number.isFinite(n) && n >= a && n <= b ? n : null; };
const str = (v: unknown, n: number) => typeof v === "string" ? v.slice(0, n) : null;

function clean(st: Record<string, unknown>) {
  return {
    lang: str(st.lang, 5), tz: str(st.tz, 64), tzo: int(st.tzo, -900, 900),
    enabled: st.enabled !== false, freq: ["few", "normal", "more"].includes(st.freq as string) ? st.freq : "normal",
    qs: int(st.qs, 0, 24) ?? 22, qe: int(st.qe, 0, 23) ?? 7,
    fast_last: int(st.fast_last, 0, 9e15), fast_h: int(st.fast_h, 1, 96),
    day: typeof st.day === "string" && /^\d{4}-\d\d-\d\d$/.test(st.day) ? st.day : null,
    open: int(st.open, 0, 50), total: int(st.total, 0, 50), streak: int(st.streak, 0, 100000), seen: int(st.seen, 0, 9e15),
    e1_closed: typeof st.e1c === "string" && /^\d{4}-\d\d-\d\d$/.test(st.e1c) ? st.e1c : null,
    e1_inv: typeof st.e1i === "string" && /^\d{4}-\d\d-\d\d$/.test(st.e1i) ? st.e1i : null,
    ...(typeof st.cn === "string" ? { cn: safeName(st.cn) } : {}),
    ...(st.pillars && typeof st.pillars === "object" ? { pillars: pills(st.pillars as Record<string, unknown>) } : {}),
    updated_at: new Date().toISOString(),
  };
}

function pills(p: Record<string, unknown>) { const o: Record<string, boolean> = {}; for (const k of ["a", "b", "c", "d", "n"]) o[k] = p[k] !== false && p[k] !== 0; o.i = p.i !== false && p.i !== 0; return o; } /* i: meal ideas (20 Dec 2026) */
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
/* the account behind a login token, checked by Supabase Auth itself; null when missing or not valid */
async function who(tok: unknown): Promise<string | null> {
  if (typeof tok !== "string" || tok.length < 20 || tok.length > 4000) return null;
  try {
    const r = await fetch(URL0 + "/auth/v1/user", { headers: { apikey: SRK, Authorization: "Bearer " + tok } });
    if (!r.ok) return null; const u = await r.json(); return u && typeof u.id === "string" && UUID.test(u.id) ? u.id : null;
  } catch (_e) { return null; }
}

async function fromApp(b: Record<string, unknown>) {
  const sub = (b.sub || {}) as Record<string, unknown>, keys = (sub.keys || {}) as Record<string, unknown>;
  const endpoint = sub.endpoint as string;
  if (!okEndpoint(endpoint)) return J({ ok: false, err: "endpoint" }, 400);
  if (b.a === "unsub") { await db(T + "?" + eq(endpoint), { method: "DELETE" }); return J({ ok: true }); }
  const p256dh = str(keys.p256dh, 200), auth = str(keys.auth, 100);
  if (!p256dh || !auth || p256dh.length < 80 || auth.length < 16) return J({ ok: false, err: "keys" }, 400);
  const row: Record<string, unknown> = { endpoint, p256dh, auth, ...clean((b.st || {}) as Record<string, unknown>) };
  const uid = await who(b.tok); if (uid) row.uid = uid;
  await db(T + "?on_conflict=endpoint", { method: "POST", headers: { Prefer: "resolution=merge-duplicates,return=minimal" }, body: JSON.stringify(row) });
  if (b.a === "test") {
    const cur = (await db(T + "?select=last_test&" + eq(endpoint)))[0] || {};
    const now = Date.now(); if (cur.last_test && now - cur.last_test < 20000) return J({ ok: true, sent: false, wait: true });
    await db(T + "?" + eq(endpoint), { method: "PATCH", body: JSON.stringify({ last_test: now }) });
    const st = await push(row as Row, { t: "LOWiSPIKE", b: words(lang(row as Row), "test"), q: "", tag: "lowi-test" }, 600, JWK, PUB, SUBJ, "high");
    if (st === 404 || st === 410) await db(T + "?" + eq(endpoint), { method: "DELETE" });
    return J({ ok: st >= 200 && st < 300, sent: st >= 200 && st < 300, status: st });
  }
  return J({ ok: true });
}

/* what A and B can talk about: real recent feed photos (not test accounts) and community-rated products */
async function context(now: number): Promise<Ctx> {
  const ctx: Ctx = {};
  try {
    const since = new Date(now - 3 * 864e5).toISOString();
    const [posts, tests] = await Promise.all([
      db("/rest/v1/posts?select=id,who,cap,user_id,created_at&photo_url=not.is.null&cap=not.is.null&created_at=gte." + since + "&order=created_at.desc&limit=40"),
      db("/rest/v1/profiles?select=id&or=(test.eq.true,bot.eq.true)&limit=1000"),
    ]);
    const bad = new Set((tests || []).map((x: { id: string }) => x.id));
    ctx.posts = (posts || []).filter((p: { user_id?: string; cap?: string }) => !(p.user_id && bad.has(p.user_id)) && (p.cap || "").trim().length > 3)
      .map((p: { id: string; who: string; cap: string; user_id?: string; created_at: string }) => ({ id: p.id, who: p.who, cap: p.cap, user_id: p.user_id, at: Date.parse(p.created_at) }));
  } catch (_e) { ctx.posts = []; }
  try {
    ctx.products = await db("/rest/v1/products?select=id,name,brand,store,verdict&hidden=eq.false&verdict=in.(better,ok)&order=catches.desc&limit=60") || [];
  } catch (_e) { ctx.products = []; }
  return ctx;
}

async function send(r: PRow, n: { id: string; title: string; body: string; q: string; ttl: number }, now: number, urgency = "normal") {
  const st = await push(r, { t: n.title, b: n.body, q: n.q, tag: "lowi-" + n.id.replace(/^e.*/, "e").replace(/^nb-.*/, "nb") }, n.ttl, JWK, PUB, SUBJ, urgency);
  if (st === 404 || st === 410) { await db(T + "?" + eq(r.endpoint), { method: "DELETE" }); return "gone"; }
  if (st >= 200 && st < 300) { await db(T + "?" + eq(r.endpoint), { method: "PATCH", body: JSON.stringify({ ...after(r, n, now), ...afterPillar(r, n, now), fails: 0 }) }); return "sent"; }
  const f = (+((r as Record<string, unknown>).fails as number) || 0) + 1;
  if (f >= 6) await db(T + "?" + eq(r.endpoint), { method: "DELETE" }); else await db(T + "?" + eq(r.endpoint), { method: "PATCH", body: JSON.stringify({ fails: f, last_push: now }) });
  return "fail:" + st;
}

async function cron(dry: boolean, at?: number) {
  const rows: PRow[] = await db(T + "?select=*&enabled=eq.true&limit=2000");
  const now = at || Date.now(), out: unknown[] = []; let sent = 0, gone = 0, fail = 0;
  const ctx = await context(now);
  await Promise.all(rows.map(async r => {
    const n = decide(r, now) || decidePillar(r, now, ctx); if (!n) return;
    if (dry) { out.push({ e: r.endpoint.slice(0, 40), n }); return; }
    try {
      const res = await send(r, n, now);
      if (res === "sent") sent++; else if (res === "gone") gone++; else { fail++; out.push({ e: r.endpoint.slice(0, 40), st: res }); }
    } catch (e) { fail++; out.push({ e: r.endpoint.slice(0, 40), err: String(e).slice(0, 120) }); }
  }));
  return J({ ok: true, rows: rows.length, sent, gone, fail, out });
}

/* C: energy received. The sender's phone calls this after a shot lands on a real person. One push per sender and receiver
   every 6 hours, at most 30 a day per sender; the receiver's quiet hours, cap and half-hour bundling decide between now and
   the queue (sent later by cron as one summary). Nothing when the receiver has the app open on that device. */
async function energy(b: Record<string, unknown>) {
  const from = await who(b.tok); if (!from) return J({ ok: false, err: "login" }, 401);
  const to = String(b.to || ""); if (!UUID.test(to) || to === from) return J({ ok: false, err: "to" }, 400);
  const prof: { id: string; name?: string; bot?: boolean; test?: boolean }[] = await db("/rest/v1/profiles?select=id,name,bot,test&id=in.(" + from + "," + to + ")");
  const sp = prof.find(p => p.id === from), rp = prof.find(p => p.id === to);
  if (!rp || rp.bot || (rp.test && !(sp && sp.test))) return J({ ok: true, sent: 0, why: "target" }); /* test accounts only reach test accounts */
  const now = Date.now();
  const pair = await db("/rest/v1/n1_energy_log?select=at&from_uid=eq." + from + "&to_uid=eq." + to + "&at=gte." + new Date(now - 6 * 36e5).toISOString() + "&limit=1");
  if (pair.length) return J({ ok: true, sent: 0, why: "pair" });
  const day = await db("/rest/v1/n1_energy_log?select=at&from_uid=eq." + from + "&at=gte." + new Date(now - 864e5).toISOString() + "&limit=31");
  if (day.length >= 30) return J({ ok: true, sent: 0, why: "sender" });
  await db("/rest/v1/n1_energy_log", { method: "POST", headers: { Prefer: "return=minimal" }, body: JSON.stringify({ from_uid: from, to_uid: to }) });
  const name = safeName(sp && sp.name, 24) || "?";
  const rows: PRow[] = await db(T + "?select=*&enabled=eq.true&uid=eq." + to + "&limit=10");
  let sent = 0, queued = 0, skipped = 0;
  for (const r of rows) {
    if (!on(r, "c")) { skipped++; continue; }
    if (r.seen && now - r.seen < 2 * 6e4) { skipped++; continue; }
    if (energyOpen(r, now)) { const res = await send(r, energyNow(r, name), now, "high"); if (res === "sent") { sent++; continue; } }
    const q = (Array.isArray(r.energy_q) ? r.energy_q : []).filter(x => x && now - x.at < 3 * 864e5).slice(-9);
    q.push({ n: name, at: now });
    await db(T + "?" + eq(r.endpoint), { method: "PATCH", body: JSON.stringify({ energy_q: q }) }); queued++;
  }
  return J({ ok: true, sent, queued, skipped, devices: rows.length });
}

/* C, server side (25 Oct 2026, release task): every energy shot that lands is a row in public.energy_gifts (galaxy task,
   limits enforced there). A database trigger calls this action right after each insert, and cron calls it every 5 minutes as
   a fallback. Rows are claimed first (pushed_at set in one update that only takes rows still open), so two runs never push
   the same shot twice. A receiver who was online in the galaxy saw it happen: no push. One push per sender and receiver
   every 6 hours (n1_energy_log, shared with the older app hook); the receiver's quiet hours, cap and half-hour bundling
   decide between now and the queue. No secret needed: it only ever handles shots the database already accepted. */
async function gifts() {
  const since = new Date(Date.now() - 3 * 864e5).toISOString(), stamp = new Date().toISOString();
  const claimed: { id: number; from_id: string; to_id: string; to_online: boolean }[] = await db(
    "/rest/v1/energy_gifts?pushed_at=is.null&seen_at=is.null&created_at=gte." + since + "&select=id,from_id,to_id,to_online",
    { method: "PATCH", headers: { Prefer: "return=representation" }, body: JSON.stringify({ pushed_at: stamp }) }) || [];
  const todo = claimed.filter(g => !g.to_online && UUID.test(g.from_id) && UUID.test(g.to_id));
  if (!todo.length) return J({ ok: true, claimed: claimed.length, sent: 0, queued: 0 });
  const ids = [...new Set(todo.flatMap(g => [g.from_id, g.to_id]))];
  const prof: { id: string; name?: string }[] = await db("/rest/v1/profiles?select=id,name&id=in.(" + ids.join(",") + ")") || [];
  const nameOf = (id: string) => safeName((prof.find(p => p.id === id) || {}).name, 24) || "?";
  const now = Date.now(); let sent = 0, queued = 0, skipped = 0;
  const byTo = new Map<string, string[]>();
  for (const g of todo) {
    const pair = await db("/rest/v1/n1_energy_log?select=at&from_uid=eq." + g.from_id + "&to_uid=eq." + g.to_id + "&at=gte." + new Date(now - 6 * 36e5).toISOString() + "&limit=1");
    if (pair.length) { skipped++; continue; }
    await db("/rest/v1/n1_energy_log", { method: "POST", headers: { Prefer: "return=minimal" }, body: JSON.stringify({ from_uid: g.from_id, to_uid: g.to_id }) });
    const l = byTo.get(g.to_id) || []; const n = nameOf(g.from_id); if (l.indexOf(n) < 0) l.push(n); byTo.set(g.to_id, l);
  }
  for (const [to, names] of byTo) {
    const rows: PRow[] = await db(T + "?select=*&enabled=eq.true&uid=eq." + to + "&limit=10") || [];
    for (const r of rows) {
      if (!on(r, "c")) { skipped++; continue; }
      if (r.seen && now - r.seen < 2 * 6e4) { skipped++; continue; }
      if (energyOpen(r, now)) {
        const n = names.length === 1 ? energyNow(r, names[0]) : energyNudge(r, names);
        const res = await send(r, n, now, "high"); if (res === "sent") { sent++; continue; }
      }
      const q = (Array.isArray(r.energy_q) ? r.energy_q : []).filter(x => x && now - x.at < 3 * 864e5);
      for (const n of names) q.push({ n, at: now });
      await db(T + "?" + eq(r.endpoint), { method: "PATCH", body: JSON.stringify({ energy_q: q.slice(-9) }) }); queued++;
    }
  }
  return J({ ok: true, claimed: claimed.length, sent, queued, skipped });
}

/* Nibblo's meal posts: the post as the notification needs it (dish, Recipe Book id), only while its Chat message exists */
async function nbPost(id: string): Promise<NbPost | null> {
  if (!nbSlot(id)) return null;
  const [msg, post] = await Promise.all([
    db("/rest/v1/messages?select=id,created_at&id=eq." + id + "&limit=1"),
    db("/rest/v1/posts?select=rec,meta&id=eq.s" + id + "&limit=1"),
  ]);
  if (!msg || !msg.length) return null;
  const p = (post && post[0]) || {}, meta = (p.meta || {}) as Record<string, unknown>;
  return { id, rec: typeof p.rec === "string" ? p.rec : null, dish: typeof meta.dish === "string" ? meta.dish : null, at: Date.parse(msg[0].created_at) };
}
/* claims every fresh, not yet announced Nibblo post (nibblo_log.pushed_at) and sends it once. dry (cron key): nothing
   claimed or sent, only who would get what for the given post id. No secret needed otherwise: it only announces posts
   the database itself wrote, once each. */
async function nibblo(dry?: { id: string; at?: number }) {
  const now = dry && dry.at ? dry.at : Date.now();
  let ids: string[];
  if (dry) ids = [dry.id];
  else {
    const since = new Date(now - NB_FRESH_MIN * 6e4).toISOString();
    const claimed: { id: string }[] = await db("/rest/v1/nibblo_log?pushed_at=is.null&posted_at=gte." + since + "&select=id",
      { method: "PATCH", headers: { Prefer: "return=representation" }, body: JSON.stringify({ pushed_at: new Date(now).toISOString() }) }) || [];
    ids = claimed.map(c => c.id);
  }
  if (!ids.length) return J({ ok: true, posts: 0, sent: 0 });
  const rows: PRow[] = await db(T + "?select=*&enabled=eq.true&limit=2000") || [];
  let sent = 0, skipped = 0, fail = 0, gone = 0; const out: unknown[] = [];
  for (const id of ids) {
    const post = await nbPost(id); if (!post) { out.push({ id, err: "no post" }); continue; }
    if (dry) post.at = null;
    await Promise.all(rows.map(async r => {
      const n = decideNibblo(r, now, post); if (!n) { skipped++; return; }
      if (dry) { out.push({ e: r.endpoint.slice(0, 40), uid: r.uid || null, t: n.title, b: n.body, q: n.q }); return; }
      try {
        const res = await send(r, n, now);
        if (res === "sent") sent++; else if (res === "gone") gone++; else { fail++; out.push({ e: r.endpoint.slice(0, 40), st: res }); }
      } catch (e) { fail++; out.push({ e: r.endpoint.slice(0, 40), err: String(e).slice(0, 120) }); }
    }));
  }
  return J({ ok: true, posts: ids.length, rows: rows.length, sent, skipped, gone, fail, out });
}
/* one test notification of the newest (or given) Nibblo post to ONE account's phones, nothing recorded (cron key only) */
async function nbtest(b: Record<string, unknown>) {
  const uid = String(b.uid || ""); if (!UUID.test(uid)) return J({ ok: false, err: "uid" }, 400);
  let id = typeof b.id === "string" ? b.id : "";
  if (!nbSlot(id)) { const last = await db("/rest/v1/nibblo_log?select=id&order=posted_at.desc&limit=1") || []; id = last[0] ? last[0].id : ""; }
  const post = await nbPost(id); if (!post) return J({ ok: false, err: "no post" }, 404);
  const rows: PRow[] = await db(T + "?select=*&enabled=eq.true&uid=eq." + uid + "&limit=10") || [];
  const res: unknown[] = [];
  for (const r of rows) {
    const n = nbNudge(r, post); if (!n) continue;
    const st = await push(r, { t: n.title, b: n.body, q: n.q, tag: "lowi-nb" }, n.ttl, JWK, PUB, SUBJ, "normal");
    res.push({ e: r.endpoint.slice(0, 40), st, t: n.title, b: n.body, q: n.q });
  }
  return J({ ok: true, id, rows: rows.length, res });
}

/* 20 Dec 2026, meal ideas (idea.ts). Run by the 5-minute cron. For every signed-in phone that may get the day's idea right now (switch on,
   around a meal, not at night, no reminder today, app not open), the best fresh meal someone else shared; one per person and local day,
   claimed in n1_idea_log BEFORE anything is sent (a second run, or a second phone, finds the claim and sends nothing). The pushes go through
   send(), so the phone row records "i" for today and the reminders (decide, decidePillar) stay quiet that day. Reads only Community meal
   posts that are already public to every member (supabase/tx/idea_push_20261220.sql n1_idea_posts) and who is close to whom or blocked
   (n1_idea_ties). dry (cron key): nothing claimed or sent, only who would get which idea. */
async function ideas(dry: boolean, at?: number) {
  const now = at || Date.now();
  const rows: PRow[] = await db(T + "?select=*&enabled=eq.true&uid=not.is.null&limit=3000") || [];
  const byUid = new Map<string, PRow[]>();
  for (const r of rows) { if (!r.uid || !UUID.test(r.uid) || !ideaOpen(r, now)) continue; const l = byUid.get(r.uid) || []; l.push(r); byUid.set(r.uid, l); }
  if (!byUid.size) return { ok: true, people: 0, sent: 0 };
  const posts: Post[] = await db("/rest/v1/rpc/n1_idea_posts", { method: "POST", body: JSON.stringify({ p_since: new Date(now - IDEA_FRESH_H * 36e5).toISOString() }) }) || [];
  const cands = posts.map(p => cand(p, now)).filter(Boolean) as Cand[];
  if (!cands.length) return { ok: true, people: byUid.size, posts: posts.length, sent: 0 };
  const uids = [...byUid.keys()], from = [...new Set(cands.map(c => c.from))];
  const close = new Map<string, Set<string>>(), blocked = new Map<string, Set<string>>(), had = new Map<string, Set<string>>(), tests = new Set<string>();
  const add = (m: Map<string, Set<string>>, k: string, v: string) => { const s = m.get(k) || new Set<string>(); s.add(v); m.set(k, s); };
  const since = new Date(now - 3 * 864e5).toISOString();
  for (let i = 0; i < uids.length; i += 80) {
    const part = uids.slice(i, i + 80);
    const ties: { to_uid: string; from_uid: string; close: boolean; blocked: boolean }[] = await db("/rest/v1/rpc/n1_idea_ties", { method: "POST", body: JSON.stringify({ p_to: part, p_from: from }) }) || [];
    for (const t of ties) { if (t.blocked) add(blocked, t.to_uid, t.from_uid); else if (t.close) add(close, t.to_uid, t.from_uid); }
    const ins = part.join(",");
    for (const l of (await db("/rest/v1/n1_idea_log?select=to_uid,message_id&to_uid=in.(" + ins + ")&at=gte." + since + "&limit=5000") || [])) if (l.message_id) add(had, l.to_uid, l.message_id);
    try { for (const l of (await db("/rest/v1/n1_follow_log?select=to_uid,message_id&to_uid=in.(" + ins + ")&at=gte." + since + "&limit=5000") || [])) if (l.message_id) add(had, l.to_uid, l.message_id); } catch (_e) { /* follow meals not installed */ }
    for (const p of (await db("/rest/v1/profiles?select=id,test,bot&id=in.(" + ins + ")") || [])) { if (p.test) tests.add(p.id); if (p.bot) byUid.delete(p.id); }
  }
  let sent = 0, skipped = 0, fail = 0; const out: unknown[] = [];
  for (const [uid, devs] of byUid) {
    const c = pickIdea(cands, uid, { close: close.get(uid), blocked: blocked.get(uid), had: had.get(uid), test: tests.has(uid) });
    if (!c) { skipped++; continue; }
    const day = local(now, devs[0].tz, devs[0].tzo).day;
    if (dry) { for (const r of devs) { const n = ideaNudge(r, c, day); out.push({ uid, e: r.endpoint.slice(0, 40), t: n.title, b: n.body, q: n.q }); } continue; }
    /* the claim: one row per person and day (primary key); a conflict means another run or phone already has today's idea */
    try { await db("/rest/v1/n1_idea_log", { method: "POST", headers: { Prefer: "return=minimal" }, body: JSON.stringify({ to_uid: uid, day, message_id: c.id, from_uid: c.from }) }); }
    catch (_e) { skipped++; continue; }
    let ok = false;
    for (const r of devs) {
      try { const res = await send(r, ideaNudge(r, c, day), now); if (res === "sent") ok = true; else if (res !== "gone") { fail++; out.push({ e: r.endpoint.slice(0, 40), st: res }); } }
      catch (e) { fail++; out.push({ e: r.endpoint.slice(0, 40), err: String(e).slice(0, 120) }); }
    }
    if (ok) sent++;
    else { try { await db("/rest/v1/n1_idea_log?to_uid=eq." + uid + "&day=eq." + day, { method: "DELETE" }); } catch (_e) { /* the claim stays: no second try today */ } }
  }
  /* the book stays short: once an hour, rows older than 14 days go */
  if (!dry && new Date(now).getUTCMinutes() < 5) { try { await db("/rest/v1/n1_idea_log?at=lt." + new Date(now - 14 * 864e5).toISOString(), { method: "DELETE" }); } catch (_e) { /* next hour */ } }
  return { ok: true, people: byUid.size, posts: cands.length, sent, skipped, fail, out };
}

/* 19 Dec 2026, follow meals (follow.ts; the owner: "if you follow someone, you get a notification and see exactly what they cooked").
   The database calls this right after a Community meal post lands (trigger n1_follow_meal_push, supabase/tx/follow_meals_20261219.sql).
   No secret needed: it only handles a fresh meal post the database already accepted, and each post is claimed once (n1_follow_done),
   so calling it again sends nothing. Its own book (n1_follow_log): one push per followed person in 24 h and three in 24 h per follower,
   never in quiet hours (nothing is queued), never to a phone with the app open. It does not touch the companion's reminder budget
   (push() directly, not send()). Test accounts only reach test accounts; bots announce nothing. */
async function follow(b: Record<string, unknown>) {
  const id = str(b.id, 64) || ""; if (!/^[A-Za-z0-9_-]{4,64}$/.test(id)) return J({ ok: false, err: "id" }, 400);
  const now = Date.now();
  const msg = ((await db("/rest/v1/messages?select=id,user_id,body,room,created_at&id=eq." + encodeURIComponent(id) + "&limit=1")) || [])[0];
  if (!msg || msg.room !== "all" || !isMealBody(msg.body) || !UUID.test(String(msg.user_id || ""))) return J({ ok: true, sent: 0, why: "post" });
  if (now - Date.parse(msg.created_at) > FOLLOW_FRESH_MIN * 6e4) return J({ ok: true, sent: 0, why: "old" });
  try { await db("/rest/v1/n1_follow_done", { method: "POST", headers: { Prefer: "return=minimal" }, body: JSON.stringify({ message_id: id }) }); }
  catch (_e) { return J({ ok: true, sent: 0, why: "done" }); }
  const from = String(msg.user_id);
  const fol: { follower: string }[] = await db("/rest/v1/meal_follows?select=follower&followee=eq." + from + "&limit=3000") || [];
  const ids = [...new Set(fol.map(f => f.follower).filter(x => UUID.test(x) && x !== from))];
  if (!ids.length) return J({ ok: true, sent: 0, why: "nobody" });
  const prof: { id: string; name?: string; bot?: boolean; test?: boolean }[] = [];
  const logs: { to_uid: string; from_uid: string; at: string }[] = [], rows: PRow[] = [];
  const since = new Date(now - 864e5).toISOString();
  for (let i = 0; i < ids.length; i += 80) {
    const part = ids.slice(i, i + 80).join(",");
    prof.push(...(await db("/rest/v1/profiles?select=id,name,bot,test&id=in.(" + part + (i ? "" : "," + from) + ")") || []));
    logs.push(...(await db("/rest/v1/n1_follow_log?select=to_uid,from_uid,at&to_uid=in.(" + part + ")&at=gte." + since + "&limit=5000") || []));
    rows.push(...(await db(T + "?select=*&enabled=eq.true&uid=in.(" + part + ")&limit=2000") || []));
  }
  const sp = prof.find(p => p.id === from); if (!sp || sp.bot) return J({ ok: true, sent: 0, why: "poster" });
  const name = safeName(sp.name, 24);
  let sent = 0, skipped = 0, gone = 0;
  for (const to of ids) {
    const rp = prof.find(p => p.id === to);
    if (!rp || rp.bot || (sp.test && !rp.test)) { skipped++; continue; }
    const mine = logs.filter(l => l.to_uid === to).map(l => ({ from_uid: l.from_uid, at: Date.parse(l.at) }));
    if (!followAllowed(mine, from, now)) { skipped++; continue; }
    let ok = false;
    for (const r of rows.filter(x => x.uid === to)) {
      if (!followOpen(r, now)) continue;
      try {
        const n = followNudge(r, name);
        const st = await push(r, { t: n.title, b: n.body, q: n.q, tag: "lowi-follow" }, n.ttl, JWK, PUB, SUBJ, "normal");
        if (st === 404 || st === 410) { gone++; await db(T + "?" + eq(r.endpoint), { method: "DELETE" }); }
        else if (st >= 200 && st < 300) ok = true;
      } catch (_e) { /* this phone is skipped */ }
    }
    if (ok) { sent++; await db("/rest/v1/n1_follow_log", { method: "POST", headers: { Prefer: "return=minimal" }, body: JSON.stringify({ to_uid: to, from_uid: from, message_id: id }) }); }
    else skipped++;
  }
  return J({ ok: true, followers: ids.length, sent, skipped, gone });
}

/* 30 Dec 2026, mini courses (course.ts): a course the owner posted with "Send a notification" on goes to every phone that may get it, once.
   Run by the 5-minute cron; phones where it is night, or where the app is open, get it at a later run (three days at most). The claim in
   course_told stands before anything is sent; the phone is kept as a hash, not as its address. No new course: one short question, no more. */
async function phoneKey(e: string) { const h = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(e)); return [...new Uint8Array(h)].slice(0, 16).map((x) => x.toString(16).padStart(2, "0")).join(""); }
async function courses() {
  const now = Date.now(), since = new Date(now - COURSE_FRESH_H * 36e5).toISOString();
  const list: Course[] = await db("/rest/v1/courses?select=id,title,items&live=eq.true&tell=eq.true&created_at=gte." + since + "&order=created_at.desc&limit=3") || [];
  if (!list.length) return;
  const rows: PRow[] = (await db(T + "?select=*&enabled=eq.true&limit=5000") || []).filter((r: PRow) => courseOpen(r, now));
  for (const c of list) {
    const told = new Set((await db("/rest/v1/course_told?select=phone&course=eq." + c.id + "&limit=10000") || []).map((x: { phone: string }) => x.phone));
    for (const r of rows) {
      const n = courseNudge(r, c), phone = await phoneKey(r.endpoint); if (!n || told.has(phone)) continue;
      try { await db("/rest/v1/course_told", { method: "POST", headers: { Prefer: "return=minimal" }, body: JSON.stringify({ course: c.id, phone }) }); } catch (_e) { continue; }
      try {   /* its own small book (course_told): it does not use up the companion's one reminder a day */
        const st = await push(r, { t: n.title, b: n.body, q: n.q, tag: "lowi-course" }, n.ttl, JWK, PUB, SUBJ, "normal");
        if (st === 404 || st === 410) await db(T + "?" + eq(r.endpoint), { method: "DELETE" });
      } catch (_e) { /* claimed: it is not tried again, two of the same would be worse */ }
    }
  }
}

/* 31 Dec 2026, the same meal posted twice (penalty.ts): right after the owner's tap (penalty_give) and from the cron. No secret needed: it
   only sends what the database already holds, once each (pushed_at is claimed before anything goes out). */
async function penalties() {
  const now = Date.now(), P = "/rest/v1/photo_penalties?";
  const open: { message_id: string; user_id: string; amt: number }[] = await db(P + "select=message_id,user_id,amt&pushed_at=is.null&lifted_at=is.null&created_at=gte." +
    new Date(now - PENALTY_FRESH_H * 36e5).toISOString() + "&limit=50") || [];
  let sent = 0;
  for (const x of open) {
    if (!UUID.test(x.user_id)) continue;
    const rows: PRow[] = (await db(T + "?select=*&enabled=eq.true&uid=eq." + x.user_id + "&limit=10") || []).filter((r: PRow) => penaltyOpen(r, now)); if (!rows.length) continue;
    const got = await db(P + "message_id=eq." + encodeURIComponent(x.message_id) + "&pushed_at=is.null&lifted_at=is.null", { method: "PATCH", headers: { Prefer: "return=representation" }, body: JSON.stringify({ pushed_at: new Date(now).toISOString() }) });
    if (!Array.isArray(got) || !got.length) continue;   /* another run took it */
    for (const r of rows) {
      const n = penaltyNudge(r, x.amt);
      try {
        const st = await push(r, { t: n.title, b: n.body, q: n.q, tag: "lowi-penalty" }, n.ttl, JWK, PUB, SUBJ, "high");
        if (st === 404 || st === 410) await db(T + "?" + eq(r.endpoint), { method: "DELETE" }); else if (st >= 200 && st < 300) sent++;
      } catch (_e) { /* next phone */ }
    }
  }
  return { ok: true, open: open.length, sent };
}
/* 1 Jan 2027, the owner filled in somebody's Kitchen (kitchen.ts): right after the owner's tap and from the cron. No secret needed, for the
   same reason as above: only what the database holds, once each, claimed first. */
async function kitchens() {
  const now = Date.now(), P = "/rest/v1/kitchen_gifts?";
  const open: { uid: string; id: string; video: string | null }[] = await db(P + "select=uid,id,video&note=is.true&pushed_at=is.null&taken_at=is.null&ready_at=gte." + new Date(now - KITCHEN_FRESH_H * 36e5).toISOString() + "&limit=50") || [];
  let sent = 0;
  for (const x of open) {
    if (!UUID.test(x.uid) || !UUID.test(x.id)) continue;
    const rows: PRow[] = (await db(T + "?select=*&enabled=eq.true&uid=eq." + x.uid + "&limit=10") || []).filter((r: PRow) => kitchenOpen(r, now)); if (!rows.length) continue;
    const got = await db(P + "uid=eq." + x.uid + "&id=eq." + x.id + "&pushed_at=is.null&taken_at=is.null", { method: "PATCH", headers: { Prefer: "return=representation" }, body: JSON.stringify({ pushed_at: new Date(now).toISOString() }) });
    if (!Array.isArray(got) || !got.length) continue;   /* another run took it */
    for (const r of rows) {
      const n = kitchenNudge(r, !!x.video);
      try {
        const st = await push(r, { t: n.title, b: n.body, q: n.q, tag: "lowi-kitchen" }, n.ttl, JWK, PUB, SUBJ, "high");
        if (st === 404 || st === 410) await db(T + "?" + eq(r.endpoint), { method: "DELETE" }); else if (st >= 200 && st < 300) sent++;
      } catch (_e) { /* next phone */ }
    }
  }
  return { ok: true, sent };
}

async function announce(b: Record<string, unknown>, key: string) {
  const K = Deno.env.get("N1_ANNOUNCE_KEY") || "";
  if (!K || K.length < 24 || key !== K) return J({ ok: false }, 401);
  const id = str(b.id, 60) || "", tx = (b.t || {}) as Record<string, string>, bx = (b.b || {}) as Record<string, string>;
  if (!/^[a-z0-9-]{4,60}$/.test(id) || !bx.en) return J({ ok: false, err: "bad" }, 400);
  try { await db("/rest/v1/n1_announce", { method: "POST", headers: { Prefer: "return=minimal" }, body: JSON.stringify({ id }) }); }
  catch (_e) { return J({ ok: false, err: "already sent" }, 409); }
  const rows: Row[] = await db(T + "?select=endpoint,p256dh,auth,lang,enabled&enabled=eq.true&limit=5000") || [];
  let sent = 0, gone = 0, failed = 0;
  for (const r of rows) {
    if (!okEndpoint(r.endpoint)) continue;
    const l = lang(r), title = String(tx[l] || tx.en || "LOWiSPIKE").slice(0, 80), body = String(bx[l] || bx.en).slice(0, 240);
    try {
      const st = await push(r, { t: title, b: body, q: "", tag: "lowi-" + id.slice(0, 30) }, 3 * 86400, JWK, PUB, SUBJ, "normal");
      if (st === 404 || st === 410) { gone++; await db(T + "?" + eq(r.endpoint), { method: "DELETE" }); } else if (st >= 200 && st < 300) sent++; else failed++;
    } catch (_e) { failed++; }
  }
  return J({ ok: true, id, devices: rows.length, sent, gone, failed });
}

Deno.serve(async req => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return J({ ok: false }, 405);
  let b: Record<string, unknown> = {};
  try { const t = await req.text(); if (t.length > 8000) return J({ ok: false, err: "size" }, 413); b = t ? JSON.parse(t) : {}; } catch (_e) { return J({ ok: false, err: "json" }, 400); }
  try {
    if (b.a === "cron") {
      if (!CRON || req.headers.get("x-n1-key") !== CRON) return J({ ok: false }, 401);
      if (!b.dry) { try { await gifts(); } catch (_e) { /* the pillar pushes still go out */ } }
      if (!b.dry) { try { await races(db, send, T); } catch (_e) { /* the ride_races table may be missing; nothing else depends on it */ } }
      if (!b.dry && IDEAS_ON) { try { await ideas(false); } catch (_e) { /* the idea tables may be missing (supabase/tx/idea_push_20261220.sql) */ } }
      if (!b.dry) { try { await courses(); } catch (_e) { /* the tables may be missing (supabase/tx/courses_20261230.sql) */ } }
      if (!b.dry) { try { await penalties(); } catch (_e) { /* the table may be missing (supabase/tx/photo_penalty_20261231.sql) */ } }
      if (!b.dry) { try { await kitchens(); } catch (_e) { /* the table may be missing (supabase/tx/kitchen_gifts_20270101.sql) */ } }
      if (AUTO_OFF && !b.dry) return J({ ok: true, off: true });
      if (!b.dry) { try { await nibblo(); } catch (_e) { /* fallback only; the database trigger is the main path */ } }
      return await cron(!!b.dry, typeof b.at === "number" ? b.at : undefined);
    }
    if (b.a === "save" || b.a === "unsub" || b.a === "test") return await fromApp(b);
    if (b.a === "energy") return await energy(b);
    /* 28 Nov 2026 (Emmanuel: "I want a one-time push notification ... for everything that's now set"): one announcement to every phone
       with notifications on, in its own language. Only with the one-time server key N1_ANNOUNCE_KEY (set for the send, removed after),
       and each announcement id goes out once (public.n1_announce), so a second call sends nothing. */
    if (b.a === "announce") return await announce(b, req.headers.get("x-n1-announce") || "");
    if (b.a === "gifts") return await gifts();
    if (b.a === "follow") return await follow(b);
    if (b.a === "penalty") return J(await penalties());
    if (b.a === "kitchen") return J(await kitchens());
    /* 20 Dec 2026: who would get which meal idea now (or at b.at), nothing claimed or sent (dry unless {dry:false}); cron key only */
    if (b.a === "ideas") {
      if (!CRON || req.headers.get("x-n1-key") !== CRON) return J({ ok: false }, 401);
      return J(await ideas(b.dry !== false || !IDEAS_ON, typeof b.at === "number" ? b.at : undefined));
    }
    if (b.a === "nibblo" || b.a === "nbtest") {
      const key = !!CRON && req.headers.get("x-n1-key") === CRON;
      if (b.a === "nbtest") return key ? await nbtest(b) : J({ ok: false }, 401);
      if (b.dry) return key && typeof b.id === "string" ? await nibblo({ id: b.id, at: typeof b.at === "number" ? b.at : undefined }) : J({ ok: false }, 401);
      if (AUTO_OFF) return J({ ok: true, off: true });
      return await nibblo();
    }
    return J({ ok: false, err: "action" }, 400);
  } catch (e) { return J({ ok: false, err: String(e).slice(0, 200) }, 500); }
});
