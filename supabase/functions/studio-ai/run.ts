// studio-ai/run.ts (10 Dec 2026, owner message 13: "I should be able to see what it's doing in the back end ... I can see the internal
// conversation that's going on. I want that"). The I/O half of the text engine (engine.ts is the pure half): the blueprint / DNA cache
// (public.studio_blueprints), one row per run (public.studio_runs: its events, so a phone that slept gets its texts back) and the actions
// write / run / stop / study. index.ts hands in what it owns as `deps` (who, userId, cors, clip, knowledgeSearch); this file never imports
// index.ts. Every top-level name starts with run / RUN_.
// 30 Dec 2026 (DECISIONS.md "instant things: the app's own AI again"): there is no model and no key in this file. A run is
//   1. READ, YOU, WISH, PLAN in code,
//   2. one question (helper.ts): two candidates per part and a strict check of each. A few texts (up to 12) are answered at once by the
//      app's own AI; a big batch the person sends on purpose (by:"own", up to 30) is one job for their OWN assistant,
//   3. the code checks, the verdicts and the PICK in code,
//   4. at most one more question for the parts that got nothing.
// With the assistant the request is over between 1 and 3: it answered 202 with the events so far, and the phone sends it again when the
// answer is in (or asks for the run by its id). Everything a later request needs lies in the ask's `keep`, so nothing is worked out twice.
import { ENG_UUID, ENG_OWN, engReq, engPool, engKey, engMemberKey, engDnaKey, engDnaFallback, engParseWish, engKnowledge, engPlan, engPlanEvent, engExampleEvent, engPrompts, engOwnAsk, engOwnVerdict, engEchoes, engEchoFail, engChecks, engPick, engSay, engClip, engDraftText, engAltOf, engMain } from "./engine.ts";
import { helper, helperStop, type Helper } from "./helper.ts";
import { clean, langName } from "./write.ts";

type RunWho = { sub: string; why?: string };
type RunDeps = {
  who: (req: Request, f: string) => Promise<RunWho>; userId: (req: Request) => Promise<string>;
  cors: (req: Request) => Record<string, string>; clip: (s: unknown, n: number) => string; knowledgeSearch: (tsq: string, lim: number) => Promise<string[]>;
};
// deno-lint-ignore no-explicit-any
type RunAny = any;

const runEnv = (k: string) => (typeof Deno !== "undefined" && Deno.env ? Deno.env.get(k) : "") || "";
const runOut = (req: Request, deps: RunDeps, status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { ...deps.cors(req), "Content-Type": "application/json" } });
/* the person behind a request: members carry their id as the subject, the owner's is read from the session */
const runUid = (req: Request, w: RunWho, deps: RunDeps) => w.sub === "owner" ? deps.userId(req) : Promise.resolve(w.sub);

/* ---------- database (service role; the tables have row level security and no client write grants) ---------- */
async function runRest(path: string, init: RequestInit = {}): Promise<Response | null> {
  const url = runEnv("SUPABASE_URL"), key = runEnv("SUPABASE_SERVICE_ROLE_KEY"); if (!url || !key) return null;
  try { return await fetch(url + "/rest/v1/" + path, { ...init, headers: { apikey: key, Authorization: "Bearer " + key, "Content-Type": "application/json", ...((init.headers || {}) as Record<string, string>) } }); } catch (_e) { return null; }
}
async function runRows(path: string): Promise<RunAny[] | null> {
  const r = await runRest(path); if (!r || !r.ok) return null;
  try { const j = await r.json(); return Array.isArray(j) ? j : null; } catch (_e) { return null; }
}
/* the blueprints and profiles worked out before 30 Dec 2026 stay useful; no new ones are made (the assistant reads the original itself) */
async function runCacheGet(keys: string[]): Promise<Record<string, RunAny>> {
  const ks = Array.from(new Set(keys.filter(Boolean))), out: Record<string, RunAny> = {}, parts: string[][] = [];
  for (let i = 0; i < ks.length; i += 40) parts.push(ks.slice(i, i + 40));
  await Promise.all(parts.map(async (p) => {
    const rows = await runRows("studio_blueprints?select=key,data,model&key=in.(" + p.map((k) => "\"" + k + "\"").join(",") + ")");
    for (const r of rows || []) if (r && r.key && r.data) out[r.key] = r.data;
  }));
  return out;
}

/* ---------- one run ---------- */
type RunC = { slot: number; cand: number; text: string; point: string; outline?: string[]; words: number; pass: boolean; score: number; s: Record<string, number>; checked: boolean; code: string[]; reason: string; got: string; fix: string; repair: boolean; fails?: string[] };
type RunKeep = { show: RunAny[]; plan: RunAny; ectx: RunAny; R: RunAny; t0: number };
const RUN_FRESH = 140_000;   /* a server request lives at most 150 s: an instant run older than this is not being written any more */
type RunLog = { t0: number; seq: number; events: RunAny[] };
function runEmit(log: RunLog, type: string, data: Record<string, unknown>) {
  log.seq++; if (log.events.length < 600) log.events.push({ type, seq: log.seq, t: Date.now() - log.t0, ...data });
}
const runStep = (log: RunLog, id: string, state: string, p: Record<string, unknown> = {}) => runEmit(log, "step", { id, state, p, say: engSay(id, state, p) });
/* a log that goes on where an earlier request of the same run stopped */
const runLogOf = (k: RunKeep): RunLog => { const events = k.show.slice(); return { t0: k.t0, seq: events.reduce((m, e) => Math.max(m, Number(e.seq) || 0), 0), events }; };
const RUN_PLACE = { broll: "the text on screen of their clips, Creator Studio", spoken: "the line they read out on camera, Creator Studio" } as Record<string, string>;

/* READ, YOU, WISH, PLAN: code only; what comes out is everything the rest of the run needs */
async function runPlan(R: RunAny, sub: string, deps: RunDeps): Promise<RunKeep> {
  const spoken = R.kind === "spoken", log: RunLog = { t0: Date.now(), seq: 0, events: [] }, owner = sub === "owner", n = spoken ? R.n : R.targets.length;
  runEmit(log, "start", { run: R.run, kind: R.kind, n, lang: R.lang, writer: "", editor: "" });
  runStep(log, "start", "ok", { n, handle: R.account.handle, lang: R.lang });
  const pool: RunAny[] = R.pool, own = pool.filter((e) => e.own).map((e) => e.hook || e.screen).filter(Boolean).slice(0, 10);
  const pasteEx: RunAny = R.paste ? engPool([{ id: "paste", who: "you", screen: R.paste, fmt: spoken ? "talk" : "text", hook: spoken ? R.paste : "" }], 1)[0] : null;
  const [keys, mkeys, pasteKey, dnaKey, recent] = await Promise.all([
    Promise.all(pool.map((e) => engKey(e))), owner ? [] as string[] : Promise.all(pool.map((e) => engMemberKey(sub, e))), pasteEx ? (owner ? engKey(pasteEx) : engMemberKey(sub, pasteEx)) : "", engDnaKey(R.account, R.liked, own, R.lang),
    runRows("studio_runs?select=donors,angles,fails&subject=eq." + encodeURIComponent(sub) + "&status=in.(done,stop)&order=created_at.desc&limit=10"),
  ]);
  const cache = await runCacheGet(keys.concat(mkeys, pasteKey ? [pasteKey] : [], [dnaKey]));
  pool.forEach((e, i) => { e.bp = cache[keys[i]] || cache[mkeys[i]] || null; });
  if (pasteEx) pasteEx.bp = cache[pasteKey] || null;
  runStep(log, "read", "ok", { n: pool.length, studied: pool.filter((e) => e.bp).length });
  /* a profile worked out before stays in use; without one the creator's own words go into the job whole (engOwnAsk), so it is "thin" only
     when they told the Studio next to nothing */
  const fall = engDnaFallback(R.account, R.lang), dna: RunAny = cache[dnaKey] || { ...fall, thin: (R.account.bio + " " + R.account.about).trim().length < 40 };
  runStep(log, "you", "ok", { niche: dna.niche, thin: !!dna.thin });
  if (dna.thin) runStep(log, "thin", "warn", {});
  const wish = engParseWish(R.ask, pool, R.lang), lang = wish.lang || R.lang;
  if (R.ask) runStep(log, "wish", "ok", { wish: R.ask });
  if (wish.only) runStep(log, "only", wish.only.ok ? "ok" : "warn", { who: wish.only.who, n: wish.only.n });
  let knowledge: string[] = [];
  if (wish.know) { knowledge = await engKnowledge(wish, dna, deps.knowledgeSearch).catch(() => []); if (knowledge.length) runStep(log, "know", "ok", { n: knowledge.length, topic: wish.topic }); }
  const stats: Record<string, { ok: number; bad: number }> = {};
  for (const r of recent || []) { const d = r && r.fails && r.fails._d; if (d && typeof d === "object") for (const k of Object.keys(d)) { const x = stats[k] = stats[k] || { ok: 0, bad: 0 }; x.ok += Number(d[k] && d[k].ok) || 0; x.bad += Number(d[k] && d[k].bad) || 0; } }
  const plan: RunAny = engPlan({ kind: R.kind, lang, targets: R.targets, n, pool, dna, wish, recentDonors: (recent || []).slice(0, 3).flatMap((r) => r.donors || []), recentAngles: (recent || []).slice(0, 2).flatMap((r) => r.angles || []), run: R.run, paste: pasteEx, stats });
  plan.donors.forEach((d: RunAny, i: number) => runEmit(log, "example", engExampleEvent(d, i + 1)));
  runEmit(log, "plan", engPlanEvent(plan));
  runStep(log, "plan", "ok", { n, mix: plan.mix });
  if (plan.short) runStep(log, "short", "warn", plan.short);
  runStep(log, "write", "run", { n: plan.slots.length * 2 });
  const ectx = { kind: R.kind, lang, ui: R.ui, dna, liked: R.liked.slice(0, 12), ask: R.ask, paste: R.paste, knowledge };
  return { show: log.events, plan: { slots: plan.slots, mix: plan.mix }, ectx, t0: log.t0,
    R: { run: R.run, kind: R.kind, n, ui: R.ui, by: R.by, paste: R.paste, avoid: R.avoid, account: { name: R.account.name, bio: R.account.bio, about: R.account.about } } };
}
const runAsk = (k: RunKeep) => ({ kind: "write", place: RUN_PLACE[k.R.kind], lang: langName(k.ectx.lang), schema: ENG_OWN, quick: k.R.by === "own" ? false : { max: 16384, temp: 0.9, smart: true, ms: 45_000 } });

/* from the assistant's answer to the finished texts. Every request of a run walks the same way again (code only, the same answers), and
   ends early (helper.ts throws) when the next answer is not there yet. */
async function runFinish(h: Helper, k: RunKeep): Promise<{ done: RunAny; events: RunAny[]; row: RunAny }> {
  const R = k.R, plan = k.plan, spoken = R.kind === "spoken", log = runLogOf(k), cands: RunC[] = [], finals: RunAny[] = [], used = new Set<string>();
  const first = await h.ask("write", { ...runAsk(k), prompt: engOwnAsk(k.ectx, R.account, engPrompts.write(k.ectx, plan.slots)), keep: k as unknown as Record<string, unknown> });
  const have = () => R.avoid.concat(finals.map((f) => f.text));
  /* one draft: cleaned and code-checked at once (a code fail is a verdict "by code"), then what the assistant said about it */
  const take = (drafts: unknown, step: string, base: number, group: RunAny[]) => {
    const counts: Record<number, number> = {}, seen = new Set<string>(), gots: string[] = [], read: string[] = [];
    for (const raw of (Array.isArray(drafts) ? drafts : []).slice(0, 80) as RunAny[]) {
      const slot = Number(raw && raw.slot), s = group.find((x) => x.slot === slot), key = slot + "|" + engDraftText(raw || {}); if (!s || seen.has(key) || (counts[slot] || 0) >= 2) continue;
      seen.add(key); counts[slot] = (counts[slot] || 0) + 1;
      /* an outline beat is never cut (a beat over 14 words fails "beat"; 30 words are kept at most) */
      const outline = spoken ? (Array.isArray(raw.outline) ? raw.outline : []).slice(0, 5).map((b: unknown) => clean(b).replace(/\n+/g, " ").split(/\s+/).slice(0, 30).join(" ")).filter(Boolean) : undefined;
      const cand = base + counts[slot], chk = engChecks(engDraftText(raw), s, { have: have(), paste: R.paste, ui: R.ui, outline });
      const c: RunC = { slot, cand, text: chk.text, point: engClip(raw.point, 240), outline, words: chk.words, pass: false, score: 0, s: {}, checked: true, code: chk.fails, reason: chk.reason, got: "", fix: chk.fix, repair: step === "fix" };
      cands.push(c); gots.push(engClip(raw.got, 240)); read.push(c.text);
      runEmit(log, step === "fix" ? "repair" : "draft", { slot, cand, text: c.text, point: c.point, ...(spoken ? { outline } : {}) });
      if (c.code.length) { runEmit(log, "verdict", { slot, cand, pass: false, score: 0, s: {}, safe: true, got: "", same: true, fails: c.code, reason: c.reason, by: "code" }); continue; }
      /* the same reading given to two different drafts: the second was never read, so it does not pass (LS-STUDIO-EDITOR-ECHO) */
      const v0 = engOwnVerdict(raw, { slot, cand, text: c.text, pattern: s.donor ? s.donor.pattern : "other" });
      const v = engEchoes(gots, read).includes(gots.length - 1) ? engEchoFail(v0) : v0;
      Object.assign(c, { pass: v.pass, score: v.score, s: v.s, reason: v.reason, got: v.got, fix: v.fix, fails: v.fails });
      runEmit(log, "verdict", { slot, cand, pass: v.pass, score: v.score, s: v.s, safe: v.safe, got: v.got, same: v.same, fails: v.fails, reason: v.reason, by: "editor" });
    }
  };
  const open = () => plan.slots.filter((s: RunAny) => !s.spare && !finals.some((f) => f.slot === s.slot)).map((s: RunAny) => s.slot);
  const pick = (spares: boolean) => { const only = open(); if (!only.length) return [];
    const p = engPick(plan.slots, cands, { kind: R.kind, only, have: finals, spares, usedSpares: used, paste: R.paste }); for (const t of p.texts) { finals.push(t); runEmit(log, "text", t); } return p.kept; };
  take(first.drafts, "write", 0, plan.slots);
  runStep(log, "write", "ok", { n: cands.length });
  const why: Record<string, number> = {}; for (const c of cands) if (!c.pass) { const f = runMainFail(c); why[f] = (why[f] || 0) + 1; }
  runStep(log, "check", "ok", { ok: cands.filter((c) => c.pass).length, bad: cands.filter((c) => !c.pass).length, why });
  pick(false); let kept = pick(true);
  /* one more question for the parts that got nothing (at most 6). The texts that are there are on the page already; when this one fails,
     the run ends with them. */
  const holes = plan.slots.filter((s: RunAny) => open().includes(s.slot)).slice(0, 6);
  /* a big batch that is at least half full is a full stack already: nobody waits for the assistant a second time */
  if (holes.length && cands.length && !(R.by === "own" && finals.length * 2 >= R.n)) {
    runStep(log, "fix", "run", { n: holes.length, d: 0 });
    const items = holes.map((s: RunAny) => ({ slot: s, failed: cands.filter((c) => c.slot === s.slot).sort((a, b) => b.score - a.score).slice(0, 2).map((c) => ({ text: c.text, reason: c.reason, fix: c.fix })) }));
    try {
      const again = await h.ask("fix", { ...runAsk(k), prompt: engOwnAsk(k.ectx, R.account, engPrompts.fix(k.ectx, items)), keep: { show: log.events } });
      take(again.drafts, "fix", 2, holes); kept = pick(true);
    } catch (e) { const z = helperStop(e); if (z && z.status === 202) throw e; }
    const left = open().length; runStep(log, "fix", "ok", { n: holes.length - Math.min(holes.length, left), d: Math.min(holes.length, left) });
  }
  /* unused passing spares become one more alternative each (done.texts is what counts) */
  for (const f of finals) {
    const s = plan.slots.find((x: RunAny) => x.slot === f.slot); if (!s || (f.alts || []).length >= 3) continue;
    const sp = cands.filter((c) => c.pass && plan.slots.some((x: RunAny) => x.spare && x.slot === c.slot) && !used.has(c.slot + "." + c.cand) && c.words <= s.max).sort((a, b) => b.score - a.score)[0];
    if (sp) { used.add(sp.slot + "." + sp.cand); f.alts = (f.alts || []).concat([engAltOf(sp as RunAny, plan.slots.find((x: RunAny) => x.slot === sp.slot))]); }
  }
  finals.sort((a, b) => a.slot - b.slot);
  if (finals.length) runStep(log, "pick", "ok", { n: finals.length });
  else runEmit(log, "error", { error: "ai_failed", detail: "" });
  if (kept.length) runStep(log, "kept", "warn", { parts: plan.slots.filter((s: RunAny) => kept.includes(s.target != null ? s.target : s.slot)).map((s: RunAny) => s.slot) });
  const passed = cands.filter((c) => c.pass).length, rew = finals.filter((f) => cands.some((c) => c.repair && c.pass && c.slot === f.slot && c.text === f.text)).length, dna = k.ectx.dna;
  const done = { run: R.run, texts: finals, kept, dna: { niche: dna.niche, proof: dna.proof, audience: dna.audience, voice: dna.voice, angles: (dna.angles || []).slice(0, 4), thin: !!dna.thin, ...(dna.fallback ? { fallback: true } : {}) },
    model: "", editor: "", calls: 0, ms: Date.now() - k.t0, drafts: cands.length, passed, rewritten: rew, dropped: cands.length - passed };
  runEmit(log, "done", done);
  /* one main reason per failed draft, and each donor's passed / failed drafts ("_d", read back by runPlan: a structure that keeps failing
     to travel stops coming first) */
  const fails: Record<string, RunAny> = {}, dst: Record<string, { ok: number; bad: number }> = {};
  for (const c of cands) {
    if (!c.pass) { const f = runMainFail(c); fails[f] = (fails[f] || 0) + 1; }
    const sl = plan.slots.find((x: RunAny) => x.slot === c.slot), did = sl && sl.donor && sl.donor.id;
    if (did && did !== "paste") { const r0 = dst[did] = dst[did] || { ok: 0, bad: 0 }; if (c.pass) r0.ok++; else r0.bad++; }
  }
  if (Object.keys(dst).length) fails._d = dst;
  return { done, events: log.events, row: { status: finals.length ? "done" : "fail", events: log.events, done, donors: finals.map((f) => f.donor && f.donor.id).filter(Boolean), angles: plan.slots.filter((s: RunAny) => !s.spare).map((s: RunAny) => s.angle), fails, ms: done.ms, updated_at: new Date().toISOString() } };
}
/* why a draft failed, in one word: its code check, else what its check said, by the shared order */
function runMainFail(c: RunC): string { return engMain(c.code.length ? c.code : c.fails && c.fails.length ? c.fails : ["sense"]); }
const runPatch = (id: string, row: unknown) => runRest("studio_runs?id=eq." + id + "&status=neq.stop", { method: "PATCH", headers: { Prefer: "return=minimal" }, body: JSON.stringify(row) });

/* a run without its `done` (stopped, or from before 30 Dec 2026 and cut off): what it had made stays. done is rebuilt from its stored text
   events, the parts without one are kept, and the replay ends with error "timeout" and that done. */
function runSynth(id: string, evs: RunAny[]) {
  const texts: RunAny[] = [], events = (evs || []).filter((e: RunAny) => e && e.type !== "error" && e.type !== "done");
  for (const e of events) if (e.type === "text") { const { type: _a, seq: _b, t: _c, ...p } = e; const i = texts.findIndex((x) => x.slot === p.slot); if (i >= 0) texts[i] = p; else texts.push(p); }
  texts.sort((a, b) => a.slot - b.slot);
  const plan = events.find((e: RunAny) => e.type === "plan"), start = events.find((e: RunAny) => e.type === "start"), you = events.find((e: RunAny) => e.type === "step" && e.id === "you");
  const parts = plan ? (plan.slots || []).slice(0, Math.max(0, (plan.slots || []).length - (plan.spares || 0))) : [];
  const kept = parts.filter((s: RunAny) => !texts.some((t) => t.slot === s.slot)).map((s: RunAny) => (s.target != null ? s.target : s.slot));
  const seq = events.reduce((m: number, e: RunAny) => Math.max(m, Number(e.seq) || 0), 0), t = events.reduce((m: number, e: RunAny) => Math.max(m, Number(e.t) || 0), 0);
  const done = { run: id, texts, kept, dna: { niche: (you && you.p && you.p.niche) || "", proof: "", audience: "", voice: "", angles: [], thin: !!(you && you.p && you.p.thin) },
    model: (start && start.writer) || "", editor: (start && start.editor) || "", calls: 0, ms: t, drafts: events.filter((e: RunAny) => e.type === "draft" || e.type === "repair").length,
    passed: events.filter((e: RunAny) => e.type === "verdict" && e.pass).length, rewritten: 0, dropped: events.filter((e: RunAny) => e.type === "verdict" && !e.pass).length };
  return { done, events: events.concat([{ type: "error", seq: seq + 1, t, error: "timeout", detail: "worker" }, { type: "done", seq: seq + 2, t, ...done }]) };
}

/* ---------- action "write" ---------- */
export async function runWrite(req: Request, body: Record<string, unknown>, deps: RunDeps): Promise<Response> {
  const R = engReq(body); if (!R) return runOut(req, deps, 400, { error: "bad_request" });
  const w = await deps.who(req, R.kind === "spoken" ? "spoken" : "captions"); if (!w.sub) return runOut(req, deps, w.why ? 403 : 401, { error: w.why || "sign_in" });
  const prev = await runRows("studio_runs?select=subject,status,events,done,created_at&id=eq." + R.run), p = prev && prev[0];
  if (p) {
    if (p.subject !== w.sub) return runOut(req, deps, 400, { error: "bad_request" });
    if (p.done || p.status !== "run") { const z = p.done ? { done: p.done, events: p.events || [] } : runSynth(R.run, p.events); return runOut(req, deps, 200, { ok: true, run: R.run, done: z.done, events: z.events }); }
  }
  /* the run's own id is the name of its ask: the same Write again goes on with the same job */
  const uid = await runUid(req, w, deps), h = await helper(uid, R.run, R.ui), had = h.keep("write") as unknown as RunKeep | null;
  /* the run's row is written when its job is on its way: a tap that ends at the connect screen leaves nothing, and goes on under the same id */
  let begun = !!p;
  const begin = async () => {
    if (begun) return; begun = true;
    await runRest("studio_runs", { method: "POST", headers: { Prefer: "return=minimal" }, body: JSON.stringify({ id: R.run, subject: w.sub, uid: uid || null, kind: R.kind, status: "run", ask: R.ask || R.paste.slice(0, 300) || null, events: [] }) });
    const old = await runRows("studio_runs?select=id&subject=eq." + encodeURIComponent(w.sub) + "&order=created_at.desc&offset=20&limit=100");
    if (old && old.length) await runRest("studio_runs?id=in.(" + old.map((x: RunAny) => x.id).join(",") + ")", { method: "DELETE", headers: { Prefer: "return=minimal" } });
  };
  /* instant: the row is there before the AI is asked, so a phone that locked in the middle finds the texts under the run's id; the same
     request a second time (the phone lost the first one's answer) waits for that one instead of asking and counting twice */
  if (R.by !== "own" && !h.known) {
    if (p && Date.now() - Date.parse(p.created_at) < RUN_FRESH) return runOut(req, deps, 409, { error: "running" });
    await begin();
  }
  let z: { done: RunAny; events: RunAny[]; row: RunAny };
  try { z = await runFinish(h, had || await runPlan(R, w.sub, deps)); }
  catch (e) { const x = helperStop(e); if (x && x.status === 202) await begin(); else if (R.by !== "own" && !h.known) await runRest("studio_runs?id=eq." + R.run + "&status=neq.stop", { method: "DELETE", headers: { Prefer: "return=minimal" } });   /* nothing was made: the same Write may start again */
    else if (x && x.status === 502) await runPatch(R.run, { status: "fail", updated_at: new Date().toISOString() }); throw e; }
  await begin();
  await runPatch(R.run, z.row);
  return runOut(req, deps, 200, { ok: true, run: R.run, done: z.done, events: z.events });
}
/* ---------- action "run": where a run stands (a phone that slept, or an app that was closed): with the assistant's answer in, it is finished here ---------- */
export async function runGet(req: Request, body: Record<string, unknown>, deps: RunDeps): Promise<Response> {
  const id = String(body.id || "").toLowerCase(); if (!ENG_UUID.test(id)) return runOut(req, deps, 400, { error: "bad_request" });
  const w = await deps.who(req, "captions"); if (!w.sub) return runOut(req, deps, w.why ? 403 : 401, { error: w.why || "sign_in" });
  const look = async () => { const rows = await runRows("studio_runs?select=status,events,done,created_at&id=eq." + id + "&subject=eq." + encodeURIComponent(w.sub)); return rows && rows[0] || null; };
  let row = await look(); if (!row) return runOut(req, deps, 404, { error: "not_found" });
  const say = (status: string, events: RunAny[], done: RunAny) => runOut(req, deps, 200, { ok: true, run: { status, events, done } });
  if (row.done) return say(row.status, row.events || [], row.done);
  if (row.status === "run") {
    try {
      const h = await helper(await runUid(req, w, deps), id), k = h.keep("write") as unknown as RunKeep | null;
      if (k) { const z = await runFinish(h, k); await runPatch(id, z.row); return say(z.row.status, z.events, z.done); }
      /* the app's AI is still writing: the question is held open for a few seconds, so the texts land the moment they are there and nobody asks in circles */
      for (let i = 0; i < 6 && row && !row.done && row.status === "run" && Date.now() - Date.parse(row.created_at) < RUN_FRESH; i++) { await new Promise((r) => setTimeout(r, 1500)); row = await look(); }
      if (!row) return runOut(req, deps, 404, { error: "not_found" });   /* nothing came of it: the row is gone, the same Write may start again */
      if (row.done) return say(row.status, row.events || [], row.done);
      if (row.status === "run" && Date.now() - Date.parse(row.created_at) < RUN_FRESH) return say("run", row.events || [], null);
    } catch (e) { const x = helperStop(e); if (!x) throw e; if (x.status === 202) return say("run", (Array.isArray(x.body.show) ? x.body.show : []) as RunAny[], null); await runPatch(id, { status: "fail", updated_at: new Date().toISOString() }); }
  }
  const z = runSynth(id, row.events); return say(z.done.texts.length ? "done" : "fail", z.events, z.done);
}
/* ---------- action "stop": the job is taken back; an answer that still comes goes nowhere ---------- */
export async function runStop(req: Request, body: Record<string, unknown>, deps: RunDeps): Promise<Response> {
  const id = String(body.id || "").toLowerCase(); if (!ENG_UUID.test(id)) return runOut(req, deps, 400, { error: "bad_request" });
  const w = await deps.who(req, "captions"); if (!w.sub) return runOut(req, deps, w.why ? 403 : 401, { error: w.why || "sign_in" });
  await Promise.all([
    runRest("studio_runs?id=eq." + id + "&subject=eq." + encodeURIComponent(w.sub) + "&status=eq.run", { method: "PATCH", headers: { Prefer: "return=minimal" }, body: JSON.stringify({ status: "stop", updated_at: new Date().toISOString() }) }),
    runUid(req, w, deps).then((uid) => runRest("rpc/studio_ask_stop", { method: "POST", body: JSON.stringify({ p_uid: uid, p_ask: id }) })),
  ]);
  return runOut(req, deps, 200, { ok: true });
}
/* ---------- action "study": the blueprints that were worked out before; no new ones are made ---------- */
export async function runStudy(req: Request, body: Record<string, unknown>, deps: RunDeps): Promise<Response> {
  const w = await deps.who(req, "captions"); if (!w.sub) return runOut(req, deps, w.why ? 403 : 401, { error: w.why || "sign_in" });
  const pool = engPool(body.pool, 40); if (!pool.length) return runOut(req, deps, 400, { error: "bad_request" });
  const keys = await Promise.all(pool.map((e) => engKey(e))), cache = await runCacheGet(keys), bps: Record<string, RunAny> = {};
  pool.forEach((e, i) => { if (cache[keys[i]]) bps[e.id || "x" + (i + 1)] = cache[keys[i]]; });
  return runOut(req, deps, 200, { ok: true, bps, missing: pool.map((e, i) => (bps[e.id || "x" + (i + 1)] ? "" : e.id || "x" + (i + 1))).filter(Boolean), studied: 0 });
}
