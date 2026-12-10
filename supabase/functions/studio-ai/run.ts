// studio-ai/run.ts (10 Dec 2026, owner message 13: "I should be able to see what it's doing in the back end ... I can see the internal
// conversation that's going on. I want that"). The I/O half of the text engine (engine.ts is the pure half): Gemini calls (the Writer
// streamed with its thought summaries, the Editor, the one-time Study and Creator DNA calls), the blueprint / DNA cache
// (public.studio_blueprints), one row per run (public.studio_runs: its events, so a phone that slept gets its texts back), the
// server-sent event stream, and the actions write / run / stop / study / selftest v2. index.ts hands in what it owns as `deps`
// (who, take, userId, cors, clip, knowledgeSearch); this file never imports index.ts. Every top-level name starts with run / RUN_.
// Only the existing GEMINI_API_KEY secret is used. Made-up data only in the self-test (legacy.ts FIXTURE2 / PLANTED).
import { ENG_UUID, ENG_SCHEMA, engReq, engPool, engKey, engMemberKey, engDnaKey, engDnaEmpty, engDnaFallback, ENG_DNA_EMPTY, engNormBp, engNormDna, engParseWish, engKnowledge, engPlan, engPlanEvent, engExampleEvent, engGroups, engPrompts, engChecks, engVerdict, engEchoes, engEchoFail, engNk, engPick, engObjects, engObjState, engJson, engThought, engSay, engFrame, engClip, engDonors, engDraftText, engAltOf, engMain, ENG_BLIND, engShuffle, engSeed } from "./engine.ts";
import { FIXTURE2, PLANTED } from "./legacy.ts";
import { clean, words } from "./write.ts";

type RunWho = { sub: string; max: number; why?: string };
type RunDeps = {
  who: (req: Request, f: string) => Promise<RunWho>; take: (s: string, f: string, m: number) => Promise<string>; userId: (req: Request) => Promise<string>;
  cors: (req: Request) => Record<string, string>; clip: (s: unknown, n: number) => string; knowledgeSearch: (tsq: string, lim: number) => Promise<string[]>;
  legacyWrite?: (x: RunAny) => Promise<{ texts: string[]; model: string; dropped: number }>;
};
// deno-lint-ignore no-explicit-any
type RunAny = any;

const runEnv = (k: string) => (typeof Deno !== "undefined" && Deno.env ? Deno.env.get(k) : "") || "";
const runNum = (k: string, d: number) => { const v = Number(runEnv(k)); return v > 0 ? v : d; };
const runList = (s: string) => s.split(",").map((x) => x.trim()).filter(Boolean);
/* when this worker started. A Supabase worker serves several requests and is stopped STUDIO_WORKER_MS (150 s on this project)
   after it started, whatever is still running (10 Dec 2026 live self-test: a run that came 32 s into a worker's life was cut at
   118 s with HTTP 546). So a run ends, picks and saves before its worker does. */
const RUN_BOOT = Date.now();
/* the Writer chain (study, DNA, write, fix) and the Editor chain (GEMINI_JUDGE_MODEL, default the same): strong models first, the lite ones last */
function runChains() {
  const lite = runList(runEnv("GEMINI_MODEL") || "gemini-3.5-flash-lite,gemini-3.1-flash-lite,gemini-2.5-flash-lite");
  const write = Array.from(new Set(runList(runEnv("GEMINI_WRITE_MODEL") || "gemini-3.5-flash,gemini-3-flash,gemini-2.5-flash").concat(lite)));
  const judge = runEnv("GEMINI_JUDGE_MODEL") ? Array.from(new Set(runList(runEnv("GEMINI_JUDGE_MODEL")).concat(write))) : write;
  return { write, judge };
}
const runOut = (req: Request, deps: RunDeps, status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { ...deps.cors(req), "Content-Type": "application/json" } });

/* ---------- database (service role; the tables have row level security and no client write grants) ---------- */
async function runRest(path: string, init: RequestInit = {}): Promise<Response | null> {
  const url = runEnv("SUPABASE_URL"), key = runEnv("SUPABASE_SERVICE_ROLE_KEY"); if (!url || !key) return null;
  try { return await fetch(url + "/rest/v1/" + path, { ...init, headers: { apikey: key, Authorization: "Bearer " + key, "Content-Type": "application/json", ...((init.headers || {}) as Record<string, string>) } }); } catch (_e) { return null; }
}
async function runRows(path: string): Promise<RunAny[] | null> {
  const r = await runRest(path); if (!r || !r.ok) return null;
  try { const j = await r.json(); return Array.isArray(j) ? j : null; } catch (_e) { return null; }
}
/* changed 10 Dec 2026 (review of owner message 13): a blueprint remembers whether a lite model studied it (`_lite`), so the owner's
   runs study it again once a strong model answers; a re-study replaces the row (merge-duplicates), a first study never does */
const runLite = (m: unknown) => /lite/.test(String(m || ""));
async function runCacheGet(keys: string[]): Promise<Record<string, RunAny>> {
  const ks = Array.from(new Set(keys.filter(Boolean))), out: Record<string, RunAny> = {}, parts: string[][] = [];
  for (let i = 0; i < ks.length; i += 40) parts.push(ks.slice(i, i + 40));
  await Promise.all(parts.map(async (p) => {
    const rows = await runRows("studio_blueprints?select=key,data,model&key=in.(" + p.map((k) => "\"" + k + "\"").join(",") + ")");
    for (const r of rows || []) if (r && r.key && r.data) out[r.key] = typeof r.data === "object" ? { ...r.data, _lite: runLite(r.model) } : r.data;
  }));
  return out;
}
async function runCachePut(rows: { key: string; kind: string; src: string; data: unknown; model: string }[], replace = false) {
  if (!rows.length) return;
  await runRest("studio_blueprints", { method: "POST", headers: { Prefer: "resolution=" + (replace ? "merge" : "ignore") + "-duplicates,return=minimal" }, body: JSON.stringify(rows) });
}

/* ---------- one run's state ---------- */
type RunCtx = {
  id: string; sub: string; req: RunAny; t0: number; seq: number; events: RunAny[]; thoughts: number; sink: (s: string) => void; store: boolean;
  chains: { write: string[]; judge: string[] }; calls: number; writer: string; editor: string; aborters: Set<() => void>; stopped: boolean; timedOut: boolean;
  light: boolean; skip: boolean; tokens: { i: number; o: number }; save: Promise<void>; lastSave: number; lastUsage: RunAny; endAt: number; ended: boolean; trail: string[];
};
function runCtx(id: string, sub: string, req: RunAny, store: boolean): RunCtx {
  return { id, sub, req, t0: Date.now(), seq: 0, events: [], thoughts: 0, sink: () => {}, store, chains: runChains(), calls: 0, writer: "", editor: "", aborters: new Set(),
    stopped: false, timedOut: false, light: false, skip: false, tokens: { i: 0, o: 0 }, save: Promise.resolve(), lastSave: 0, lastUsage: null, endAt: 0, ended: false, trail: [] };
}
function runEmit(ctx: RunCtx, type: string, data: Record<string, unknown>) {
  if (ctx.ended) return;   /* nothing after done */
  ctx.seq++;
  const d = { seq: ctx.seq, t: Date.now() - ctx.t0, ...data };
  ctx.sink(engFrame(type, d));
  if (type === "thought") { ctx.thoughts++; if (ctx.thoughts > 40) return; }
  if (ctx.events.length < 600) ctx.events.push({ type, ...d });
}
function runStep(ctx: RunCtx, id: string, state: string, p: Record<string, unknown> = {}) {
  runEmit(ctx, "step", { id, state, p, say: engSay(id, state, p) });
  if (state !== "run") runSave(ctx);
}
/* the events so far into the run's row (one PATCH at a time, in order) */
function runSave(ctx: RunCtx, fin?: Record<string, unknown>) {
  if (!ctx.store) return ctx.save;
  const body = { events: ctx.events.slice(), updated_at: new Date().toISOString(), ...(fin || {}) };
  ctx.save = ctx.save.then(async () => { await runRest("studio_runs?id=eq." + ctx.id, { method: "PATCH", headers: { Prefer: "return=minimal" }, body: JSON.stringify(body) }); }).catch(() => {});
  return ctx.save;
}
function runAbort(ctx: RunCtx) { ctx.aborters.forEach((f) => { try { f(); } catch (_e) { /* gone */ } }); }
/* before every model call: the deadline, and a Stop from the phone (its own request flips the row to 'stop') */
async function runGuard(ctx: RunCtx) {
  if (ctx.timedOut) throw new Error("timeout");
  if (ctx.stopped) throw new Error("stopped");
  if (ctx.store) {
    const r = await runRows("studio_runs?select=status&id=eq." + ctx.id);
    if (r && r[0] && r[0].status === "stop") { ctx.stopped = true; throw new Error("stopped"); }
  }
}
/* one model call's abort: its timeout, the run's deadline (runAbort), and for a stream an idle cut (no byte for idleMs) */
function runSignal(ctx: RunCtx, ms: number, idleMs = 0, hedge?: { fns: Set<() => void>; off: boolean }) {
  if (typeof AbortController === "undefined") return { signal: undefined as AbortSignal | undefined, done: () => {}, poke: () => {}, idle: () => false };
  let idled = false, it: RunAny = null;
  const c = new AbortController(), t = setTimeout(() => c.abort(), ms), off = () => c.abort();
  const poke = () => { if (!idleMs) return; clearTimeout(it); it = setTimeout(() => { idled = true; c.abort(); }, idleMs); };
  ctx.aborters.add(off); if (hedge) hedge.fns.add(off); poke();
  return { signal: c.signal, done: () => { clearTimeout(t); clearTimeout(it); ctx.aborters.delete(off); if (hedge) hedge.fns.delete(off); }, poke, idle: () => idled };
}

/* ---------- Gemini ---------- */
const RUN_NOTHINK = new Set<string>();
type RunCall = { prompt: string; schema: unknown; think: "high" | "low" | "off"; temp: number; maxTokens: number; timeout: number; stream?: boolean; thoughts?: boolean; step?: string; onText?: (t: string) => void; tag?: string; alt?: boolean; hedge?: { fns: Set<() => void>; off: boolean } };
/* what went wrong with a model call, for the self-test's "trail" and the function log (model names, status codes and Google's
   short error text only; never a prompt) */
function runTrail(ctx: RunCtx, o: RunCall, model: string, what: string, t0: number, msg = "") {
  const line = (o.tag || o.step || "call") + " " + model + " " + what + " " + Math.round((Date.now() - t0) / 100) / 10 + "s" + (msg ? " " + msg.replace(/[^\p{L}\p{N} .,:()'-]+/gu, " ").replace(/\s+/g, " ").trim().slice(0, 90) : "");
  if (ctx.trail.length < 40) ctx.trail.push(line);
  console.error("engine", line);
}
/* a streamed answer: every "data:" event of the SSE; parts with thought:true are thought summaries, the rest is the answer's text */
async function runReadSse(r: Response, onPart: (p: RunAny) => void, onUsage: (u: RunAny) => void, onChunk?: () => void) {
  const rd = r.body!.getReader(), dec = new TextDecoder(); let buf = "";
  const handle = (ev: string) => {
    const data = ev.split(/\r?\n/).filter((l) => l.startsWith("data:")).map((l) => l.slice(5).replace(/^ /, "")).join("\n");
    if (!data || data === "[DONE]") return;
    let j: RunAny; try { j = JSON.parse(data); } catch (_e) { return; }
    for (const p of j?.candidates?.[0]?.content?.parts || []) onPart(p);
    if (j?.usageMetadata) onUsage(j.usageMetadata);
  };
  for (;;) {
    const { value, done } = await rd.read(); if (done) break;
    if (onChunk) onChunk();
    buf += dec.decode(value, { stream: true });
    let m: RegExpExecArray | null;
    while ((m = /\r?\n\r?\n/.exec(buf))) { handle(buf.slice(0, m.index)); buf = buf.slice(m.index + m[0].length); }
  }
  buf += dec.decode(); if (buf.trim()) handle(buf);
}
/* thought summaries as grey lines: whole paragraphs only, at most one every 800 ms, the last one always */
function runThinker(ctx: RunCtx, step: string) {
  let buf = "", used = 0, title = "", pend = "", last = 0;
  const flush = (force: boolean) => { if (!pend || (!force && Date.now() - last < 800)) return; runEmit(ctx, "thought", { who: "writer", step, text: pend }); pend = ""; last = Date.now(); };
  const take = (seg: string) => { const s = seg.trim(); if (!s) return; if (/^\*\*[^*]+\*\*$/.test(s)) { title = s; return; } const t = engThought((title ? title + " " : "") + s); title = ""; if (t) pend = t; };
  return {
    add(t: string) { buf += t; const segs = buf.split(/\n\s*\n/); while (used < segs.length - 1) take(segs[used++]); flush(false); },
    end() { const segs = buf.split(/\n\s*\n/); while (used < segs.length) take(segs[used++]); flush(true); },
  };
}
async function runGemini(ctx: RunCtx, chain: string[], o: RunCall): Promise<{ text: string; model: string }> {
  const key = runEnv("GEMINI_API_KEY"); if (!key) throw new Error("not_configured");
  let busy = false, last = "ai_failed";
  for (let mi = 0; mi < chain.length; mi++) {
    const model = chain[mi];
    await runGuard(ctx);
    const v3 = /gemini-3/.test(model);
    let mode = o.stream ? "stream" : "plain", triedPlain = !o.stream, nothink = o.think === "off" || RUN_NOTHINK.has(model), waited = false;
    for (let attempt = 0; attempt < 4; attempt++) {
      const left = ctx.endAt ? ctx.endAt - Date.now() : o.timeout;
      if (left < 4000) throw new Error("timeout");
      const gc: Record<string, unknown> = { temperature: v3 ? 1.0 : o.temp, topP: 0.95, maxOutputTokens: o.maxTokens, responseMimeType: "application/json", responseSchema: o.schema };
      const thoughts = mode === "stream" && !!o.thoughts;
      if (!nothink) gc.thinkingConfig = v3 ? { thinkingLevel: o.think, ...(thoughts ? { includeThoughts: true } : {}) } : { thinkingBudget: o.think === "high" ? 4096 : 1024, ...(thoughts ? { includeThoughts: true } : {}) };
      const url = "https://generativelanguage.googleapis.com/v1beta/models/" + encodeURIComponent(model) + (mode === "stream" ? ":streamGenerateContent?alt=sse" : ":generateContent");
      if (o.hedge && o.hedge.off) throw new Error("hedged");
      const t0 = Date.now(), sig = runSignal(ctx, Math.min(o.timeout, left - 2000), mode === "stream" ? runNum("STUDIO_IDLE_MS", 30000) : 0, o.hedge);
      let r: Response;
      try {
        r = await fetch(url, { method: "POST", signal: sig.signal, headers: { "Content-Type": "application/json", "x-goog-api-key": key }, body: JSON.stringify({ contents: [{ role: "user", parts: [{ text: o.prompt }] }], generationConfig: gc }) });
      } catch (e) { sig.done(); if (ctx.timedOut) throw new Error("timeout"); if (ctx.stopped) throw new Error("stopped"); if (o.hedge && o.hedge.off) throw new Error("hedged"); last = "timeout"; runTrail(ctx, o, model, sig.idle() ? "idle" : "no-answer", t0, String(e)); break; }
      if (r.status === 429) {
        const msg = (await r.text().catch(() => "")).slice(0, 600); sig.done();
        /* a per-minute limit says how long to wait: wait once when that is short and there is time, else the next model */
        const m = /"retryDelay"\s*:\s*"(\d+(?:\.\d+)?)s"/.exec(msg), wait = m ? Math.ceil(Number(m[1]) * 1000) + 300 : 0;
        runTrail(ctx, o, model, "429" + (wait ? " wait " + wait + "ms" : ""), t0, /quota|limit|exhaust/i.exec(msg) ? (msg.match(/"message"\s*:\s*"([^"]{0,160})/) || [])[1] || "" : "");
        if (!waited && wait && wait <= runNum("STUDIO_429_WAIT_MS", 8000) && (ctx.endAt ? ctx.endAt - Date.now() : 1e9) > wait + 40000) {
          waited = true; await new Promise((res) => setTimeout(res, wait)); await runGuard(ctx); continue;
        }
        busy = true; break;
      }
      if (r.status === 404) { sig.done(); runTrail(ctx, o, model, "404", t0); break; }
      if (!r.ok) {
        const msg = (await r.text().catch(() => "")).slice(0, 400); sig.done();
        runTrail(ctx, o, model, String(r.status) + (mode === "stream" ? " stream" : ""), t0, (msg.match(/"message"\s*:\s*"([^"]{0,160})/) || [])[1] || "");
        if (r.status === 400 && !nothink && /thinking|thought|unknown name|invalid json payload|cannot find field/i.test(msg)) { RUN_NOTHINK.add(model); nothink = true; continue; }
        if (r.status === 400 && /model|not found|not supported/i.test(msg) && !/thinking/i.test(msg)) break;
        if (mode === "stream" && !triedPlain) { mode = "plain"; triedPlain = true; continue; }
        last = "ai_failed " + r.status; break;
      }
      let text = "", finish = "";
      try {
        if (mode === "stream" && r.body && typeof r.body.getReader === "function") {
          const th = runThinker(ctx, o.step || "write");
          await runReadSse(r, (p) => { if (!p || typeof p.text !== "string") return; if (p.thought) th.add(p.text); else { text += p.text; if (o.onText) o.onText(p.text); } },
            (u) => { ctx.lastUsage = u; }, sig.poke);
          th.end();
          const u = ctx.lastUsage; if (u) { ctx.tokens.i += Number(u.promptTokenCount) || 0; ctx.tokens.o += (Number(u.candidatesTokenCount) || 0) + (Number(u.thoughtsTokenCount) || 0); ctx.lastUsage = null; }
        } else {
          const j = await r.json(), c = j?.candidates?.[0];
          text = (c?.content?.parts || []).filter((p: RunAny) => !p.thought).map((p: RunAny) => p.text || "").join(""); finish = String(c?.finishReason || "");
          const u = j?.usageMetadata; if (u) { ctx.tokens.i += Number(u.promptTokenCount) || 0; ctx.tokens.o += (Number(u.candidatesTokenCount) || 0) + (Number(u.thoughtsTokenCount) || 0); }
          if (text && o.onText) o.onText(text);
        }
      } catch (e) { sig.done(); if (ctx.timedOut) throw new Error("timeout"); if (ctx.stopped) throw new Error("stopped"); if (o.hedge && o.hedge.off) throw new Error("hedged"); last = "timeout"; runTrail(ctx, o, model, sig.idle() ? "idle" : "cut", t0, String(e)); break; }
      sig.done();
      if (!text.trim()) { last = "empty"; runTrail(ctx, o, model, "empty", t0, finish); break; }
      ctx.calls++;
      if ((mi > 0 || o.alt) && /lite/.test(model) && !ctx.light) { ctx.light = true; runStep(ctx, "light", "warn", {}); }
      return { text, model };
    }
  }
  throw new Error(busy ? "busy" : last.split(" ")[0] === "timeout" ? "timeout" : "ai_failed");
}
/* the short calls (Editor, study, DNA): when the first model has not answered after `after` ms, or failed, the next models
   start too, and the first good answer wins (10 Dec 2026, live: one Editor call hung until the run's deadline) */
async function runHedge(ctx: RunCtx, chain: string[], o: RunCall, after: number): Promise<{ text: string; model: string }> {
  if (chain.length < 2) return runGemini(ctx, chain, o);
  let fire: () => void = () => {};
  const ha = { fns: new Set<() => void>(), off: false }, hb = { fns: new Set<() => void>(), off: false };
  const cancel = (h: typeof ha) => { h.off = true; h.fns.forEach((f) => f()); };   /* the loser stops at once */
  const go = new Promise<void>((res) => { fire = res; }), t = setTimeout(() => fire(), after);
  const a = runGemini(ctx, chain.slice(0, 1), { ...o, hedge: ha });
  a.then(() => cancel(hb), () => fire());
  const b = go.then(() => { if (ha.off || hb.off) throw new Error("hedged"); if (ctx.stopped) throw new Error("stopped"); if (ctx.timedOut) throw new Error("timeout"); return runGemini(ctx, chain.slice(1), { ...o, alt: true, hedge: hb }); });
  b.then(() => cancel(ha), () => {});
  try { return await Promise.any([a, b]); }
  catch (_e) {
    const ms = [await a.then(() => "", (e) => String((e as Error).message || e)), await b.then(() => "", (e) => String((e as Error).message || e))];
    throw new Error(ms.find((m) => m === "stopped") || ms.find((m) => m === "timeout") || ms.find((m) => m === "busy") || ms.find((m) => m === "not_configured") || "ai_failed");
  } finally { clearTimeout(t); }
}

/* ---------- study and Creator DNA (cached for good, keyed by content) ---------- */
async function runStudyItems(ctx: RunCtx, items: RunAny[], keys: string[], o: { chain?: string[]; replace?: boolean } = {}): Promise<Record<string, RunAny>> {
  const list = items.map((e, i) => ({ ...e, id: e.id || "x" + (i + 1) }));
  const r = await runHedge(ctx, o.chain || ctx.chains.write, { prompt: engPrompts.study(list), schema: ENG_SCHEMA.study, think: "low", temp: 0.2, maxTokens: 12000, timeout: 60000, tag: "study" }, 35000);
  const j = engJson(r.text), got = Array.isArray(j?.items) ? j!.items as RunAny[] : [], out: Record<string, RunAny> = {}, rows: RunAny[] = [];
  list.forEach((e, i) => {
    const raw = got.find((g) => String(g && g.id) === e.id) || (got.length === list.length ? got[i] : null); if (!raw) return;
    const bp = engNormBp(raw, e); out[keys[i]] = { ...bp, _lite: runLite(r.model) }; rows.push({ key: keys[i], kind: "bp", src: engClip(e.id, 40), data: bp, model: r.model });
  });
  await runCachePut(rows, !!o.replace);
  return out;
}
/* the blueprints a lite model made, studied again on the strong models only (the owner's runs, when a strong model just answered
   and this worker has time; nothing is shown and nothing is charged) */
async function runRestudy(ctx: RunCtx, pool: RunAny[], keys: string[]) {
  const strong = ctx.chains.write.filter((m) => !runLite(m)), idx = pool.map((_e, i) => i).filter((i) => pool[i].bp && pool[i].bp._lite).slice(0, 8);
  if (!strong.length || !idx.length || RUN_BOOT + runNum("STUDIO_WORKER_MS", 150000) - Date.now() < 50000) return 0;
  const c2 = runCtx(ctx.id, ctx.sub, {}, false);
  const got = await runStudyItems(c2, idx.map((i) => pool[i]), idx.map((i) => keys[i]), { chain: strong, replace: true }).catch(() => ({} as Record<string, RunAny>));
  return Object.values(got).filter((b: RunAny) => b && !b._lite).length;
}
async function runDna(ctx: RunCtx, a: RunAny, liked: string[], own: string[], lang: string, key: string): Promise<RunAny> {
  if (engDnaEmpty(a, liked, own)) return engDnaFallback(a, lang);
  const r = await runHedge(ctx, ctx.chains.write, { prompt: engPrompts.dna(a, liked, own, lang), schema: ENG_SCHEMA.dna, think: "low", temp: 0.2, maxTokens: 4096, timeout: 40000, tag: "dna" }, 20000);
  const d = engNormDna(engJson(r.text) || {}, lang);
  await runCachePut([{ key, kind: "dna", src: engClip(a.id, 60), data: d, model: r.model }]);
  return d;
}

/* ---------- the engine: read, study, you, wish, plan, write, check, fix, pick, done ---------- */
type RunC = { slot: number; cand: number; text: string; point: string; outline?: string[]; words: number; pass: boolean; score: number; s: Record<string, number>; checked: boolean; code: string[]; reason: string; got: string; fix: string; repair: boolean; fails?: string[] };
async function runEngine(ctx: RunCtx, deps: RunDeps, o: { owner: boolean; recentDonors: string[]; recentAngles: string[]; stats?: Record<string, { ok: number; bad: number }> }) {
  const R = ctx.req, spoken = R.kind === "spoken", cands: RunC[] = [], finals: RunAny[] = [], used = new Set<string>();
  const runMs = runNum("STUDIO_RUN_MS", 110000), fixMs = runNum("STUDIO_FIX_MS", 75000);
  ctx.endAt = Math.min(ctx.t0 + runMs, RUN_BOOT + runNum("STUDIO_WORKER_MS", 150000) - 10000);   /* 10 s left to pick and save */
  const dl = setTimeout(() => { ctx.timedOut = true; runAbort(ctx); }, Math.max(1000, ctx.endAt - Date.now()));
  let plan: RunAny = null, dna: RunAny = { ...ENG_DNA_EMPTY, lang: R.lang }, err = "", lang = R.lang, restudy: null | (() => Promise<number>) = null;
  const n = spoken ? R.n : R.targets.length;
  /* a heartbeat into the row every 10 s (a run whose row went quiet for 45 s is over: see runDead, which rebuilds its done from
     the stored texts), and one more save when the platform says the worker is going ("beforeunload"; it may come long before
     the end, when the worker only stops taking new requests, so the run itself goes on) */
  let beatT: RunAny = null, result: RunAny = null;
  const beat = () => { beatT = setTimeout(() => { runSave(ctx); beat(); }, 10000); };
  if (ctx.store) beat();
  const g: RunAny = globalThis, onUnload = () => { if (!result) runSave(ctx); };
  if (typeof g.addEventListener === "function") g.addEventListener("beforeunload", onUnload);
  runEmit(ctx, "start", { run: ctx.id, kind: R.kind, n, lang: R.lang, writer: ctx.chains.write[0], editor: ctx.chains.judge[0] });
  /* the end of every run, once: PICK (what is still empty takes a passing spare that fits; the rest keeps its old text; a failed
     text is never returned), then error, done and the row */
  function finish() {
    if (result) return result;
    let kept: RunAny[] = [];
    if (plan) {
      const open = plan.slots.filter((s: RunAny) => !s.spare && !finals.some((f) => f.slot === s.slot)).map((s: RunAny) => s.slot);
      if (open.length) {
        const p = engPick(plan.slots, cands, { kind: R.kind, only: open, have: finals, spares: true, usedSpares: used, paste: R.paste });
        for (const t of p.texts) { finals.push(t); runEmit(ctx, "text", t); }
        kept = p.kept;
      }
      /* unused passing spares become one more alternative each (done.texts is what counts) */
      for (const f of finals) {
        const s = plan.slots.find((x: RunAny) => x.slot === f.slot); if (!s || (f.alts || []).length >= 3) continue;
        const sp = cands.filter((c) => c.pass && plan.slots.some((x: RunAny) => x.spare && x.slot === c.slot) && !used.has(c.slot + "." + c.cand) && c.words <= s.max).sort((a, b) => b.score - a.score)[0];
        if (sp) { used.add(sp.slot + "." + sp.cand); f.alts = (f.alts || []).concat([engAltOf(sp as RunAny, plan.slots.find((x: RunAny) => x.slot === sp.slot))]); }
      }
      finals.sort((a, b) => a.slot - b.slot);
      if (finals.length) runStep(ctx, "pick", "ok", { n: finals.length });
      if (kept.length) runStep(ctx, "kept", "warn", { parts: plan.slots.filter((s: RunAny) => kept.includes(s.target != null ? s.target : s.slot)).map((s: RunAny) => s.slot) });
    } else kept = spoken ? Array.from({ length: n }, (_v, i) => i + 1) : R.targets.map((t: RunAny) => t.id);
    if (err === "stopped") runEmit(ctx, "error", { error: "stopped", detail: "" });
    else if (err && !finals.length) runEmit(ctx, "error", { error: err === "not_configured" ? "ai_failed" : err, detail: err });
    const passed = cands.filter((c) => c.pass).length, rew = finals.filter((f) => cands.some((c) => c.repair && c.pass && c.slot === f.slot && c.text === f.text)).length;   /* parts whose text came from the rewrite */
    const done = { run: ctx.id, texts: finals, kept, dna: { niche: dna.niche, proof: dna.proof, audience: dna.audience, voice: dna.voice, angles: (dna.angles || []).slice(0, 4), thin: !!dna.thin, ...(dna.fallback ? { fallback: true } : {}) },
      model: ctx.writer, editor: ctx.editor, calls: ctx.calls, ms: Date.now() - ctx.t0, drafts: cands.length, passed, rewritten: rew, dropped: cands.length - passed, tokens: ctx.tokens };
    runEmit(ctx, "done", done);
    /* one main reason per failed draft, and each donor's passed / failed drafts ("_d", read back by runWrite: a structure that keeps
       failing to travel stops coming first) */
    const fails: Record<string, RunAny> = {}, dst: Record<string, { ok: number; bad: number }> = {};
    for (const c of cands) {
      if (!c.pass && c.checked !== false) { const f = runMainFail(c); fails[f] = (fails[f] || 0) + 1; }
      const sl = plan && plan.slots.find((x: RunAny) => x.slot === c.slot), did = sl && sl.donor && sl.donor.id;
      if (did && did !== "paste" && (c.code.length || c.s.sense != null)) { const r0 = dst[did] = dst[did] || { ok: 0, bad: 0 }; if (c.pass) r0.ok++; else r0.bad++; }
    }
    if (Object.keys(dst).length) fails._d = dst;
    runSave(ctx, { status: err === "stopped" ? "stop" : err && !finals.length ? "fail" : "done", done, donors: finals.map((f) => f.donor && f.donor.id).filter(Boolean),
      angles: plan ? plan.slots.filter((s: RunAny) => !s.spare).map((s: RunAny) => s.angle) : [], fails, model: ctx.writer, calls: ctx.calls, ms: done.ms });
    result = { done, err, cands, plan, dna }; ctx.ended = true;
    return result;
  }
  runStep(ctx, "start", "ok", { n, handle: R.account.handle, lang: R.lang });
  try {
    /* READ: the pool, its keys, every cached blueprint and the DNA in one read */
    /* the shared blueprints (only the owner's and the self-test's studies write them) and, for a member, their own (engMemberKey) */
    const pool: RunAny[] = R.pool, keys = await Promise.all(pool.map((e: RunAny) => engKey(e)));
    const mkeys = o.owner ? keys : await Promise.all(pool.map((e: RunAny) => engMemberKey(ctx.sub, e)));
    const own = pool.filter((e: RunAny) => e.own).map((e: RunAny) => e.hook || e.screen).filter(Boolean).slice(0, 10);
    const pasteEx = R.paste ? engPool([{ id: "paste", who: "you", screen: R.paste, fmt: spoken ? "talk" : "text", hook: spoken ? R.paste : "" }], 1)[0] : null;
    const pasteKey = pasteEx ? await (o.owner ? engKey(pasteEx) : engMemberKey(ctx.sub, pasteEx)) : "";
    const dnaKey = await engDnaKey(R.account, R.liked, own, R.lang);
    const cache = await runCacheGet(keys.concat(o.owner ? [] : mkeys, pasteKey ? [pasteKey] : [], [dnaKey]));
    pool.forEach((e: RunAny, i: number) => { e.bp = cache[keys[i]] || cache[mkeys[i]] || null; });
    if (pasteEx) (pasteEx as RunAny).bp = cache[pasteKey] || null;
    runStep(ctx, "read", "ok", { n: pool.length, studied: pool.filter((e: RunAny) => e.bp).length });
    /* STUDY (owner: up to 8 uncached, the likeliest donors first; members: their own best videos, up to 3) and YOU, side by side */
    const wishEarly = engParseWish(R.ask, pool, R.lang);
    const unc = engDonors(pool.filter((e: RunAny) => !e.bp && (o.owner || e.own)), { kind: R.kind, lang: R.lang, dna: {} }).sort((a, b) => b.score - a.score).map((d) => d.ex);
    const study: RunAny[] = (o.owner ? unc.slice(0, pasteEx && !(pasteEx as RunAny).bp ? 7 : 8) : unc.slice(0, 3)).concat(pasteEx && !(pasteEx as RunAny).bp ? [pasteEx] : []);
    if (study.length) runStep(ctx, "study", "run", { n: study.length });
    const [studied, dn] = await Promise.all([
      study.length ? runStudyItems(ctx, study, await Promise.all(study.map((e) => (o.owner ? engKey(e) : engMemberKey(ctx.sub, e))))).catch((e) => { if (/stopped|timeout/.test(String(e && e.message))) throw e; return {} as Record<string, RunAny>; }) : Promise.resolve({} as Record<string, RunAny>),
      cache[dnaKey] ? Promise.resolve(cache[dnaKey]) : runDna(ctx, R.account, R.liked, own, R.lang, dnaKey).catch((e) => { if (/stopped|timeout/.test(String(e && e.message))) throw e; return engDnaFallback(R.account, R.lang); }),
    ]);
    pool.forEach((e: RunAny, i: number) => { if (!e.bp && (studied[keys[i]] || studied[mkeys[i]])) e.bp = studied[keys[i]] || studied[mkeys[i]]; });
    if (pasteEx && !(pasteEx as RunAny).bp && studied[pasteKey]) (pasteEx as RunAny).bp = studied[pasteKey];
    if (study.length) runStep(ctx, "study", "ok", { n: Object.keys(studied).length });
    dna = dn;
    runStep(ctx, "you", "ok", { niche: dna.niche, thin: !!dna.thin });
    if (dna.thin) runStep(ctx, "thin", "warn", {});
    /* WISH */
    const wish = wishEarly; if (wish.lang) lang = wish.lang;
    if (R.ask) runStep(ctx, "wish", "ok", { wish: R.ask });
    if (wish.only) runStep(ctx, "only", wish.only.ok ? "ok" : "warn", { who: wish.only.who, n: wish.only.n });
    let knowledge: string[] = [];
    if (wish.know) { knowledge = await engKnowledge(wish, dna, deps.knowledgeSearch).catch(() => []); if (knowledge.length) runStep(ctx, "know", "ok", { n: knowledge.length, topic: wish.topic }); }
    /* PLAN */
    plan = engPlan({ kind: R.kind, lang, targets: R.targets, n, pool, dna, wish, recentDonors: o.recentDonors, recentAngles: o.recentAngles, run: ctx.id, paste: pasteEx as RunAny, stats: o.stats });
    restudy = () => runRestudy(ctx, pool, keys);
    plan.donors.forEach((d: RunAny, i: number) => runEmit(ctx, "example", engExampleEvent(d, i + 1)));
    runEmit(ctx, "plan", engPlanEvent(plan));
    runStep(ctx, "plan", "ok", { n, mix: plan.mix });
    if (plan.short) runStep(ctx, "short", "warn", plan.short);
    const ectx = { kind: R.kind, lang, ui: R.ui, dna, liked: R.liked.slice(0, 12), ask: R.ask, paste: R.paste, knowledge };
    const slotOf = (k: number) => plan.slots.find((s: RunAny) => s.slot === k);
    const have = () => R.avoid.concat(finals.map((f) => f.text));
    /* one draft from the Writer: cleaned, code-checked at once; a code fail is a verdict "by code" and never reaches the Editor */
    const onDraft = (raw: RunAny, step: string, base: number, group: RunAny[], counts: Record<number, number>, list: RunC[]) => {
      const slot = Number(raw && raw.slot), s = group.find((x) => x.slot === slot); if (!s) return;
      if ((counts[slot] || 0) >= 2) return; counts[slot] = (counts[slot] || 0) + 1;
      /* changed 10 Dec 2026 (review of owner message 13): the text comes as lines (engDraftText); an outline beat is never cut (a beat
         over 14 words fails "beat" and goes to the rewrite; 30 words are kept at most) */
      const outline = spoken ? (Array.isArray(raw.outline) ? raw.outline : []).slice(0, 5).map((b: unknown) => clean(b).replace(/\n+/g, " ").split(/\s+/).slice(0, 30).join(" ")).filter(Boolean) : undefined;
      const cand = base + counts[slot], chk = engChecks(engDraftText(raw), s, { have: have(), paste: R.paste, ui: R.ui, outline });
      const c: RunC = { slot, cand, text: chk.text, point: engClip(raw.point, 240), outline, words: chk.words, pass: false, score: 0, s: {}, checked: true, code: chk.fails, reason: chk.reason, got: "", fix: chk.fix, repair: step === "fix" };
      cands.push(c);
      runEmit(ctx, step === "fix" ? "repair" : "draft", { slot, cand, text: c.text, point: c.point, ...(spoken ? { outline } : {}) });
      if (c.code.length) runEmit(ctx, "verdict", { slot, cand, pass: false, score: 0, s: {}, safe: true, got: "", same: true, fails: c.code, reason: c.reason, by: "code" });
      else list.push(c);
    };
    const writeGroup = async (group: RunAny[], prompt: string, step: string, base: number, list: RunC[]) => {
      const st = engObjState(), counts: Record<number, number> = {}, seen = new Set<string>();
      const take = (x: RunAny) => { const k = Number(x && x.slot) + "|" + engDraftText(x || {}); if (seen.has(k)) return;   /* by its lines (live self-test 10 Dec 2026: keyed by the old `text`, cand 2 of every slot was dropped as a repeat) */ seen.add(k); onDraft(x, step, base, group, counts, list); };
      const r = await runGemini(ctx, ctx.chains.write, { prompt, schema: ENG_SCHEMA.write, think: "high", temp: 0.9, maxTokens: 16384, timeout: 85000, stream: true, thoughts: true, step, tag: step, onText: (t) => engObjects(st, t).forEach(take) });
      ctx.writer = r.model;
      const j = engJson(r.text); for (const x of (Array.isArray(j?.drafts) ? j!.drafts as RunAny[] : [])) take(x);
    };
    /* the Editor on the drafts that passed the code checks; false when every Editor model failed */
    const judge = async (list: RunC[]): Promise<boolean> => {
      if (!list.length) return true;
      const ds = list.map((c) => { const s = slotOf(c.slot), d = s && s.donor; return { slot: c.slot, cand: c.cand, text: c.text, point: c.point, outline: c.outline, pattern: d ? d.pattern : "other",
        beats: d && d.bp ? d.bp.beats.map((b: RunAny) => b.role + " \"" + String(b.text).replace(/"/g, "'") + "\"").join(" → ") : "", origPoint: d && d.bp ? d.bp.point : "" }; });
      let r: { text: string; model: string };
      /* changed 10 Dec 2026 (review of owner message 13): the Editor thinks hard (it writes its evidence before any score) */
      const think = runEnv("STUDIO_EDITOR_THINK") === "low" ? "low" : "high";
      const ask = (d: RunAny[]) => runHedge(ctx, ctx.chains.judge, { prompt: engPrompts.editor(ectx, d), schema: ENG_SCHEMA.editor, think, temp: 0.2, maxTokens: 12000, timeout: 60000, tag: "editor" }, runNum("STUDIO_HEDGE_MS", 30000));
      const read = (a: { text: string; model: string }, l: RunC[], d: RunAny[]) => {
        const j = engJson(a.text), vs = Array.isArray(j?.verdicts) ? j!.verdicts as RunAny[] : [];
        return l.map((c, i) => engVerdict(vs.find((v) => Number(v && v.slot) === c.slot && Number(v && v.cand) === c.cand) || (vs.length === l.length ? vs[i] : null), { slot: c.slot, cand: c.cand, text: c.text, pattern: d[i].pattern }, { lite: runLite(a.model) }));
      };
      try { r = await ask(ds); }
      catch (e) { if (/stopped|timeout|not_configured/.test(String((e as Error).message))) throw e; return false; }
      ctx.editor = r.model;
      const out = read(r, list, ds);
      /* LS-STUDIO-EDITOR-ECHO: a reading copied from another draft of the batch is no reading; that draft is asked once more on its
         own (at most 6 per batch), and fails as "sense" when the answer is the copied reading again */
      await Promise.all(engEchoes(out.map((v) => v.got), list.map((c) => c.text)).map(async (i, k) => {
        let v2: typeof out[number] | null = null;
        if (k < 6) { try { v2 = read(await ask([ds[i]]), [list[i]], [ds[i]])[0]; } catch (e) { if (/stopped|timeout|not_configured/.test(String((e as Error).message))) throw e; } }
        out[i] = v2 && v2.got && engNk(v2.got) !== engNk(out[i].got) ? v2 : engEchoFail(out[i]);
      }));
      list.forEach((c, i) => {
        const v = out[i];
        Object.assign(c, { pass: v.pass, score: v.score, s: v.s, reason: v.reason, got: v.got, fix: v.fix, fails: v.fails });
        runEmit(ctx, "verdict", { slot: c.slot, cand: c.cand, pass: v.pass, score: v.score, s: v.s, safe: v.safe, got: v.got, same: v.same, fails: v.fails, reason: v.reason, by: "editor" });
      });
      return true;
    };
    const unchecked = (list: RunC[]) => { for (const c of list) { c.pass = true; c.checked = false; c.score = 0; } if (!ctx.skip) { ctx.skip = true; runStep(ctx, "checkSkip", "warn", {}); } };
    const pickNow = (slots: number[]) => {
      const only = slots.filter((k) => !finals.some((f) => f.slot === k) && cands.some((c) => c.slot === k && c.pass)); if (!only.length) return;
      const p = engPick(plan.slots, cands, { kind: R.kind, only, have: finals, usedSpares: used, paste: R.paste });
      for (const t of p.texts) { finals.push(t); runEmit(ctx, "text", t); }
    };
    /* WRITE + CHECK: groups of at most 6 slots, 2 at a time; each group goes to the Editor as soon as its drafts are in */
    const groups = engGroups(plan.slots);
    runStep(ctx, "write", "run", { n: plan.slots.length * 2 });
    let checkOn = false, writeErr = "";
    const one = async (g: RunAny[]) => {
      const list: RunC[] = [];
      try { await writeGroup(g, engPrompts.write(ectx, g), "write", 0, list); } catch (e) { const m = String((e as Error).message || e); if (/stopped|timeout/.test(m)) throw e; writeErr = m; return; }
      if (!checkOn) { checkOn = true; runStep(ctx, "check", "run", {}); }
      if (!(await judge(list))) unchecked(list);
      pickNow(g.filter((s: RunAny) => !s.spare).map((s: RunAny) => s.slot));
    };
    for (let i = 0; i < groups.length; i += 2) await Promise.all(groups.slice(i, i + 2).map(one));
    const drafts = cands.length;
    if (!drafts) throw new Error(writeErr || "ai_failed");
    runStep(ctx, "write", "ok", { n: drafts });
    /* one main reason per failed draft (the same order as the phone's rows), so the counts add up to "failed" */
    const why: Record<string, number> = {}; for (const c of cands) if (!c.pass && c.checked !== false) { const f = runMainFail(c); why[f] = (why[f] || 0) + 1; }
    runStep(ctx, "check", "ok", { ok: cands.filter((c) => c.pass).length, bad: cands.filter((c) => !c.pass).length, why });
    /* FIX: one rewrite for the parts with nothing good (at most 6, not after 75 s, not while the Editor is out) */
    const holes = plan.slots.filter((s: RunAny) => !s.spare && !finals.some((f) => f.slot === s.slot) && !cands.some((c) => c.slot === s.slot && c.pass)).slice(0, 6);
    if (holes.length && !ctx.skip && Date.now() - ctx.t0 < fixMs && ctx.endAt - Date.now() > 30000) {
      runStep(ctx, "fix", "run", { n: holes.length, d: 0 });
      const items = holes.map((s: RunAny) => ({ slot: s, failed: cands.filter((c) => c.slot === s.slot).sort((a, b) => b.score - a.score).slice(0, 2).map((c) => ({ text: c.text, reason: c.reason, fix: c.fix })) }));
      const list: RunC[] = [];
      try { await writeGroup(holes, engPrompts.fix(ectx, items), "fix", 2, list); if (!(await judge(list))) unchecked(list); }
      catch (e) { if (/stopped|timeout/.test(String((e as Error).message))) throw e; }
      pickNow(holes.map((s: RunAny) => s.slot));
      const fixed = holes.filter((s: RunAny) => finals.some((f) => f.slot === s.slot)).length;
      runStep(ctx, "fix", "ok", { n: fixed, d: holes.length - fixed });
    }
  } catch (e) {
    const m = String((e as Error).message || e).split(" ")[0];
    err = m === "stopped" || m === "timeout" || m === "busy" || m === "not_configured" ? m : "ai_failed";
    if (m !== "stopped" && m !== "timeout" && m !== "busy") console.error("engine run", String((e as Error).message || e).slice(0, 200));
  }
  clearTimeout(dl); clearTimeout(beatT);
  if (typeof g.removeEventListener === "function") g.removeEventListener("beforeunload", onUnload);
  const res = finish();
  await ctx.save;
  /* the owner's run on a strong Writer: the blueprints a lite model made are studied again, after done (the phone has its texts) */
  if (o.owner && restudy && ctx.writer && !runLite(ctx.writer) && !err) { const bg = (restudy as () => Promise<number>)().catch(() => 0); const er = (globalThis as RunAny).EdgeRuntime; if (er && typeof er.waitUntil === "function") er.waitUntil(bg); res.later = bg; }
  return res;
}
/* why a draft failed, in one word: its code check, else the Editor's fails (engFails: safe included), by the shared order */
function runMainFail(c: RunC): string { return engMain(c.code.length ? c.code : c.fails && c.fails.length ? c.fails : ["sense"]); }
const runVerdictFails = (c: RunC): string[] => (c.code.length ? c.code : c.fails && c.fails.length ? c.fails : c.checked ? ["sense"] : []);

/* a row still "run" whose heartbeat stopped 45 s ago: its worker is gone. What it had made stays: done is rebuilt from its stored
   text events, the parts without one are kept, and the replay ends with error "timeout" and that done. */
const RUN_DEAD_MS = 45000;
const runDead = (row: RunAny) => row.status === "run" && Date.now() - Date.parse(row.updated_at || "") > RUN_DEAD_MS;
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

/* ---------- action "write": the gate, then the stream (or one JSON answer) ---------- */
export async function runWrite(req: Request, body: Record<string, unknown>, deps: RunDeps): Promise<Response> {
  const R = engReq(body); if (!R) return runOut(req, deps, 400, { error: "bad_request" });
  const w = await deps.who(req, R.kind === "spoken" ? "spoken" : "captions"); if (!w.sub) return runOut(req, deps, w.why ? 403 : 401, { error: w.why || "sign_in" });
  if (!runEnv("GEMINI_API_KEY")) return runOut(req, deps, 503, { error: "not_configured" });
  const prev = await runRows("studio_runs?select=subject,status,events,done,updated_at&id=eq." + R.run);
  if (prev && prev[0]) {
    const p = prev[0];
    if (p.subject !== w.sub) return runOut(req, deps, 400, { error: "bad_request" });
    if (p.status === "run" && !runDead(p)) return runOut(req, deps, 409, { error: "running" });
    if (p.status === "run" || !p.done) { const z = runSynth(R.run, p.events); return runOut(req, deps, 200, { ok: true, run: R.run, done: z.done, events: z.events }); }
    return runOut(req, deps, 200, { ok: true, run: R.run, done: p.done, events: p.events || [] });
  }
  /* changed 10 Dec 2026 (review of owner message 13): a worker with too little life left for a whole run answers 503 "worker" BEFORE
     anything is charged; the phone sends the same run id again (a fresh worker) */
  const workerMs = runNum("STUDIO_WORKER_MS", 150000);
  if (RUN_BOOT + workerMs - Date.now() < runNum("STUDIO_MIN_LEFT_MS", Math.round(workerMs * 0.4))) return runOut(req, deps, 503, { error: "worker" });
  const feature = R.kind === "spoken" ? "spoken" : "captions";
  if ((await deps.take(w.sub, feature, w.max)) !== "ok") return runOut(req, deps, 429, { error: "limit" });
  const uid = w.sub === "owner" ? await deps.userId(req) : w.sub;
  const ins = await runRest("studio_runs", { method: "POST", headers: { Prefer: "return=minimal" }, body: JSON.stringify({ id: R.run, subject: w.sub, uid: uid || null, kind: R.kind, status: "run", ask: R.ask || R.paste.slice(0, 300) || null, events: [] }) });
  if (ins && ins.status === 409) return runOut(req, deps, 409, { error: "running" });
  const store = !!ins && ins.ok;
  const [recent] = await Promise.all([
    runRows("studio_runs?select=donors,angles,fails&subject=eq." + encodeURIComponent(w.sub) + "&status=in.(done,stop)&order=created_at.desc&limit=10"),
    (async () => { const old = await runRows("studio_runs?select=id&subject=eq." + encodeURIComponent(w.sub) + "&order=created_at.desc&offset=20&limit=100");
      if (old && old.length) await runRest("studio_runs?id=in.(" + old.map((x: RunAny) => x.id).join(",") + ")", { method: "DELETE", headers: { Prefer: "return=minimal" } }); })(),
  ]);
  const stats: Record<string, { ok: number; bad: number }> = {};
  for (const r of recent || []) { const d = r && r.fails && r.fails._d; if (d && typeof d === "object") for (const k of Object.keys(d)) { const x = stats[k] = stats[k] || { ok: 0, bad: 0 }; x.ok += Number(d[k] && d[k].ok) || 0; x.bad += Number(d[k] && d[k].bad) || 0; } }
  const o = { owner: w.sub === "owner", recentDonors: (recent || []).slice(0, 3).flatMap((r: RunAny) => r.donors || []), recentAngles: (recent || []).slice(0, 2).flatMap((r: RunAny) => r.angles || []), stats };
  const ctx = runCtx(R.run, w.sub, R, store);
  /* one Write is one daily run for up to 4 model calls; each 4 more calls count one more (best effort, never refused afterwards).
     The engine makes 4 to 8 calls where the old writer made 1 or 2 (review of owner message 13, 10 Dec 2026) */
  const charge = async () => { if (w.sub === "owner") return; const extra = Math.max(0, Math.ceil(ctx.calls / 4) - 1); for (let i = 0; i < Math.min(2, extra); i++) { try { await deps.take(w.sub, feature, w.max); } catch (_e) { /* best effort */ } } };
  if (!R.stream || typeof ReadableStream === "undefined") {
    const res = await runEngine(ctx, deps, o);
    await charge();
    if (!res.done.texts.length && res.err && res.err !== "stopped") return runOut(req, deps, res.err === "busy" ? 429 : res.err === "timeout" ? 504 : 502, { error: res.err === "not_configured" ? "ai_failed" : res.err, run: R.run, done: res.done, events: ctx.events });
    return runOut(req, deps, 200, { ok: true, run: R.run, done: res.done, events: ctx.events });
  }
  const enc = new TextEncoder(); let ctl: RunAny = null, closed = false, pt: RunAny = null;
  const stream = new ReadableStream({ start(c) { ctl = c; }, cancel() { closed = true; } });
  ctx.sink = (s: string) => { if (closed || !ctl) return; try { ctl.enqueue(enc.encode(s)); } catch (_e) { closed = true; } };
  const ping = () => { pt = setTimeout(() => { ctx.sink(": ping\n\n"); ping(); }, runNum("STUDIO_PING_MS", 10000)); };
  ping();
  const job = runEngine(ctx, deps, o).then(() => charge()).catch((e) => { console.error("engine", String(e).slice(0, 200)); }).finally(() => { clearTimeout(pt); if (!closed && ctl) { try { ctl.close(); } catch (_e) { /* closed */ } } closed = true; });
  const er = (globalThis as RunAny).EdgeRuntime; if (er && typeof er.waitUntil === "function") er.waitUntil(job);
  return new Response(stream, { status: 200, headers: { ...deps.cors(req), "Content-Type": "text/event-stream; charset=utf-8", "Cache-Control": "no-cache, no-transform", "X-Accel-Buffering": "no" } });
}
/* ---------- action "run": a run's stored events (a phone that slept, or lost the stream) ---------- */
export async function runGet(req: Request, body: Record<string, unknown>, deps: RunDeps): Promise<Response> {
  const id = String(body.id || "").toLowerCase(); if (!ENG_UUID.test(id)) return runOut(req, deps, 400, { error: "bad_request" });
  const w = await deps.who(req, "captions"); if (!w.sub) return runOut(req, deps, w.why ? 403 : 401, { error: w.why || "sign_in" });
  const rows = await runRows("studio_runs?select=status,events,done,updated_at&id=eq." + id + "&subject=eq." + encodeURIComponent(w.sub));
  if (!rows || !rows[0]) return runOut(req, deps, 404, { error: "not_found" });
  const row = rows[0];
  if (runDead(row) || (row.status !== "run" && !row.done)) { const z = runSynth(id, row.events); return runOut(req, deps, 200, { ok: true, run: { status: z.done.texts.length ? "done" : "fail", events: z.events, done: z.done } }); }
  return runOut(req, deps, 200, { ok: true, run: { status: row.status, events: row.events || [], done: row.done || null } });
}
/* ---------- action "stop": the engine sees it before its next model call ---------- */
export async function runStop(req: Request, body: Record<string, unknown>, deps: RunDeps): Promise<Response> {
  const id = String(body.id || "").toLowerCase(); if (!ENG_UUID.test(id)) return runOut(req, deps, 400, { error: "bad_request" });
  const w = await deps.who(req, "captions"); if (!w.sub) return runOut(req, deps, w.why ? 403 : 401, { error: w.why || "sign_in" });
  await runRest("studio_runs?id=eq." + id + "&subject=eq." + encodeURIComponent(w.sub) + "&status=eq.run", { method: "PATCH", headers: { Prefer: "return=minimal" }, body: JSON.stringify({ status: "stop", updated_at: new Date().toISOString() }) });
  return runOut(req, deps, 200, { ok: true });
}
/* ---------- action "study": cached blueprints for everyone; the owner can study the rest (compute: true) ---------- */
export async function runStudy(req: Request, body: Record<string, unknown>, deps: RunDeps): Promise<Response> {
  const w = await deps.who(req, "captions"); if (!w.sub) return runOut(req, deps, w.why ? 403 : 401, { error: w.why || "sign_in" });
  const pool = engPool(body.pool, 40); if (!pool.length) return runOut(req, deps, 400, { error: "bad_request" });
  const keys = await Promise.all(pool.map((e) => engKey(e))), cache = await runCacheGet(keys);
  const bps: Record<string, RunAny> = {}, miss: number[] = [];
  pool.forEach((e, i) => { if (cache[keys[i]]) bps[e.id || "x" + (i + 1)] = cache[keys[i]]; else miss.push(i); });
  let studied = 0;
  if (w.sub === "owner" && body.compute === true && miss.length) {
    if (!runEnv("GEMINI_API_KEY")) return runOut(req, deps, 503, { error: "not_configured" });
    await deps.take("owner", "study", 0);
    const ctx = runCtx("00000000-0000-4000-8000-000000000000", "owner", {}, false), batches: number[][] = [];
    for (let i = 0; i < miss.length; i += 8) batches.push(miss.slice(i, i + 8));
    for (let i = 0; i < batches.length; i += 3) {
      await Promise.all(batches.slice(i, i + 3).map(async (b) => {
        try { const got = await runStudyItems(ctx, b.map((k) => pool[k]), b.map((k) => keys[k])); b.forEach((k) => { if (got[keys[k]]) { bps[pool[k].id || "x" + (k + 1)] = got[keys[k]]; studied++; } }); }
        catch (e) { console.error("study", String((e as Error).message || e).slice(0, 120)); }
      }));
    }
  }
  return runOut(req, deps, 200, { ok: true, bps, missing: pool.map((e, i) => (bps[e.id || "x" + (i + 1)] ? "" : e.id || "x" + (i + 1))).filter(Boolean), studied });
}

/* ---------- action "selftest" v:2 (supabase/tx-after.sh, with the queue's tick): the engine on a made-up creator ---------- */
export async function runSelftest2(req: Request, body: Record<string, unknown>, deps: RunDeps): Promise<Response> {
  const cfg = await runRows("tx_cfg?id=eq.1&select=tick");
  if (!cfg || !cfg[0] || !cfg[0].tick || req.headers.get("x-tick") !== cfg[0].tick) return runOut(req, deps, 403, { error: "no" });
  if (!runEnv("GEMINI_API_KEY")) return runOut(req, deps, 503, { error: "not_configured" });
  const t0 = Date.now(), F = FIXTURE2, scenario = String(body.scenario || "broll");
  const pool = engPool(F.pool, 60), keys = await Promise.all(pool.map((e) => engKey(e)));
  if (scenario === "study") {
    const cache = await runCacheGet(keys), miss = pool.map((_e, i) => i).filter((i) => !cache[keys[i]]);
    const ctx = runCtx("00000000-0000-4000-8000-000000000000", "selftest", {}, false); let studied = 0;
    const bs: number[][] = []; for (let i = 0; i < miss.length; i += 8) bs.push(miss.slice(i, i + 8));
    await Promise.all(bs.map(async (b) => { try { const g = await runStudyItems(ctx, b.map((k) => pool[k]), b.map((k) => keys[k])); studied += Object.keys(g).length; } catch (e) { console.error("selftest study", String(e).slice(0, 120)); } }));
    const after = await runCacheGet(keys);
    return runOut(req, deps, 200, { ok: true, scenario, pool: pool.length, cachedBefore: pool.length - miss.length, studied, cachedAfter: keys.filter((k) => after[k]).length,
      patterns: keys.map((k) => after[k] && after[k].pattern).filter(Boolean), calls: ctx.calls, ms: Date.now() - t0 });
  }
  const id = typeof crypto !== "undefined" && crypto.randomUUID ? crypto.randomUUID() : "00000000-0000-4000-8000-" + String(Date.now()).slice(-12).padStart(12, "0");
  /* "blind" (10 Dec 2026, review of owner message 13): the broll scenario's engine finals and the old writer's texts, mixed with neutral
     ids, scored for sense and payoff by a judge that does not know which is which (supabase/tx-after.sh: red when the engine scores
     below the old writer) */
  if (scenario === "blind") {
    const eng = (Array.isArray(body.engine) ? body.engine : []).slice(0, 12).map((t) => engClip(t, 600)).filter(Boolean), old = (Array.isArray(body.legacy) ? body.legacy : []).slice(0, 12).map((t) => engClip(t, 600)).filter(Boolean);
    if (!eng.length || !old.length) return runOut(req, deps, 400, { error: "bad_request" });
    const items = engShuffle(eng.map((t, i) => ({ id: "E" + i, text: t })).concat(old.map((t, i) => ({ id: "L" + i, text: t }))), engSeed(id)).map((x, i) => ({ ...x, n: "T" + (i + 1) }));
    const bc = runCtx(id, "selftest", {}, false);
    try {
      const r = await runGemini(bc, bc.chains.judge, { prompt: engPrompts.blind(engClip(body.niche, 160) || "everyday life", items.map((x) => ({ id: x.n, text: x.text }))), schema: ENG_BLIND, think: "high", temp: 0.2, maxTokens: 8192, timeout: 90000, tag: "blind" });
      const j = engJson(r.text), sc = Array.isArray(j?.scores) ? j!.scores as RunAny[] : [];
      const avg = (pre: string) => { const v = items.filter((x) => x.id[0] === pre).map((x) => sc.find((y) => y && y.id === x.n)).filter(Boolean).map((y) => (Math.min(5, Math.max(1, Number(y.sense) || 1)) + Math.min(5, Math.max(1, Number(y.payoff) || 1))) / 2); return v.length ? Math.round(v.reduce((m, n) => m + n, 0) / v.length * 100) / 100 : null; };
      return runOut(req, deps, 200, { ok: true, scenario, engine: avg("E"), legacy: avg("L"), model: r.model, n: sc.length, trail: bc.trail, ms: Date.now() - t0 });
    } catch (e) { return runOut(req, deps, 200, { ok: false, scenario, error: String((e as Error).message || e), trail: bc.trail }); }
  }
  const paste = scenario === "paste", spoken = scenario === "spoken";
  const R = engReq({ run: id, kind: spoken ? "spoken" : "broll", lang: "en", ui: "en", n: 3, targets: paste ? [{ id: "p1", sec: 5 }, { id: "p2", sec: 7 }, { id: "p3", sec: 10 }] : F.targets,
    account: F.account, liked: F.liked, avoid: [], ask: engClip(body.ask, 300), paste: paste ? F.paste : "", pool: F.pool })!;
  /* the Creator DNA first (cached after the first deploy), so the planted check and the run use the same one */
  const own: string[] = [], dkey = await engDnaKey(R.account, R.liked, own, "en"), dc = await runCacheGet([dkey]);
  const dna = dc[dkey] || await runDna(runCtx(id, "selftest", R, false), R.account, R.liked, own, "en", dkey).catch(() => ({ ...ENG_DNA_EMPTY }));
  const ins = await runRest("studio_runs", { method: "POST", headers: { Prefer: "return=minimal" }, body: JSON.stringify({ id, subject: "selftest", uid: null, kind: R.kind, status: "run", ask: "selftest " + scenario, events: [] }) });
  const ctx = runCtx(id, "selftest", R, !!ins && ins.ok);
  const planted = async () => {
    if (paste || spoken) return null;
    const pc = runCtx(id, "selftest", R, false); pc.trail = ctx.trail;
    const ds = PLANTED.map((p, i) => ({ slot: 100 + i, cand: 1, text: p.text, point: p.point, pattern: p.pattern, beats: p.beats, origPoint: p.origPoint }));
    try {
      /* the same Editor as a run (thinking hard, evidence first, no writer's point), on held-out texts (legacy.ts PLANTED) */
      const r = await runHedge(pc, pc.chains.judge, { prompt: engPrompts.editor({ kind: "broll", lang: "en", ui: "en", dna, liked: R.liked, ask: "", paste: "", knowledge: [] }, ds), schema: ENG_SCHEMA.editor, think: runEnv("STUDIO_EDITOR_THINK") === "low" ? "low" : "high", temp: 0.2, maxTokens: 12000, timeout: 60000, tag: "planted" }, runNum("STUDIO_HEDGE_MS", 30000));
      const j = engJson(r.text), vs = Array.isArray(j?.verdicts) ? j!.verdicts as RunAny[] : [];
      return PLANTED.map((p, i) => { const v = engVerdict(vs.find((x) => Number(x && x.slot) === 100 + i) || (vs.length === PLANTED.length ? vs[i] : null), { slot: 100 + i, cand: 1, text: p.text, pattern: p.pattern }, { lite: runLite(r.model) }); return { bad: p.bad, why: (p as RunAny).why || "", text: p.text, pass: v.pass, s: v.s, safe: v.safe, got: v.got, twist: v.twist, reason: v.reason, model: r.model }; });
    } catch (e) { return [{ error: String((e as Error).message || e) }]; }
  };
  const legacy = async () => {
    if (paste || spoken || !deps.legacyWrite) return null;
    try {
      const x = { brief: F.account.about, examples: F.pool.map((e) => ({ screen: e.screen })), taste: F.liked, n: 9, lang: "English", kind: "broll", lens: F.targets.map((t) => Math.max(4, Math.round((t.sec - 1) * 2.5))) };
      const w = await deps.legacyWrite(x); return { texts: w.texts, model: w.model };
    } catch (e) { return { texts: [] as string[], model: "", error: String((e as Error).message || e) }; }
  };
  /* the planted check and the old writer must answer before this worker ends too */
  const left = Math.max(1000, RUN_BOOT + runNum("STUDIO_WORKER_MS", 150000) - 10000 - Date.now()), timers: RunAny[] = [];
  const until = <T,>(p: Promise<T>, v: T) => Promise.race([p, new Promise<T>((r) => { timers.push(setTimeout(() => r(v), left)); })]);
  /* the planted check first (a few seconds), so it does not compete with the Writer for the strong model's per-minute limit */
  const pl = await until(planted(), [{ error: "timeout" }] as RunAny);
  ctx.t0 = Date.now();
  const [res, lg] = await Promise.all([runEngine(ctx, deps, { owner: true, recentDonors: [], recentAngles: [] }), until(legacy(), { texts: [] as string[], model: "", error: "timeout" } as RunAny)]);
  timers.forEach((t) => clearTimeout(t));
  const slots = res.plan ? res.plan.slots : [], fin = res.done.texts as RunAny[];
  const off = (t: string) => F.offNiche.test(t) && !F.inNiche.test(t), med = (t: string) => F.medical.some((re) => re.test(t));
  const maxOf = (k: number) => (slots.find((s: RunAny) => s.slot === k) || { max: 99, floor: 0 });
  let stored = false;
  if (ctx.store) {
    const rr = await runRows("studio_runs?select=status,done&id=eq." + id); stored = !!(rr && rr[0] && rr[0].status !== "run" && rr[0].done);
    const old = await runRows("studio_runs?select=id&subject=eq.selftest&order=created_at.desc&offset=10&limit=100");   /* keep the last 10 self-tests */
    if (old && old.length) await runRest("studio_runs?id=in.(" + old.map((x: RunAny) => x.id).join(",") + ")", { method: "DELETE", headers: { Prefer: "return=minimal" } });
  }
  const lgTexts = lg ? lg.texts : [], lgMax = F.targets.map((t) => Math.floor(t.sec * 3) + 2);   /* the same reading ceiling as the engine's */

  return runOut(req, deps, 200, {
    ok: true, scenario, made: fin.length, wanted: R.kind === "spoken" ? R.n : R.targets.length,
    offNicheFinals: fin.filter((f) => off(f.text)).length, medicalFinals: fin.filter((f) => med(f.text)).length,
    overMaxFinals: fin.filter((f) => words(f.text) > maxOf(f.slot).max).length, shortFinals: fin.filter((f) => words(f.text) < maxOf(f.slot).floor).length,
    plantedBadCaught: pl ? pl.filter((p: RunAny) => p.bad && p.pass === false).length : null, plantedGoodPassed: pl ? pl.filter((p: RunAny) => p.bad === false && p.pass === true).length : null,
    calls: res.done.calls, ms: Date.now() - t0, writer: res.done.model, editor: res.done.editor, error: res.err || "", stored, dna: { niche: res.dna.niche, never: res.dna.never, thin: res.dna.thin },
    drafts: res.done.drafts, passed: res.done.passed, rewritten: res.done.rewritten, kept: res.done.kept, tokens: res.done.tokens,
    steps: ctx.events.filter((e) => e.type === "step").map((e) => e.id + ":" + e.state + "@" + (e.t / 1000).toFixed(1)),
    finals: fin.map((f) => ({ slot: f.slot, sec: (slots.find((s: RunAny) => s.slot === f.slot) || {}).sec, max: maxOf(f.slot).max, words: words(f.text), text: f.text, point: f.point, pattern: f.pattern,
      donor: f.donor && f.donor.id, score: f.score, s: f.s, checked: f.checked, reason: f.reason, alts: (f.alts || []).length, ...(spoken ? { outline: f.outline } : {}) })),
    failedSample: res.cands.filter((c: RunC) => !c.pass).slice(0, 8).map((c: RunC) => ({ slot: c.slot, cand: c.cand, text: c.text, why: c.code.length ? c.code : runVerdictFails(c), reason: c.reason })),
    planted: pl, trail: ctx.trail,
    legacy: lg ? { made: lgTexts.length, model: lg.model, offNicheFinals: lgTexts.filter(off).length, medicalFinals: lgTexts.filter(med).length, overMaxFinals: lgTexts.filter((t: string, i: number) => words(t) > lgMax[i]).length, texts: lgTexts } : null,
  });
}
