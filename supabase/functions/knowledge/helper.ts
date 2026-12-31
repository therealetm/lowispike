// COPY of supabase/functions/_shared/helper.ts (scripts/sync-helper.cjs). Change it there.
// 30 Dec 2026, evening (DECISIONS.md "instant things: the app's own AI again"; Emmanuel: "some of the things where we need instant and fast
// things and seamless things are working better with Gemini. Obviously all the heavy stuff work better with [the assistant], but the stuff
// like the YouTube, the transcription, the downloading, Gemini is just in tuned"): the one place where an action of the Creator Studio
// reaches an AI, by two roads.
//   1. INSTANT: what a person waits for on the screen (H_FAST: the words of a video, a recording written down, the cut, a translation, a
//      few texts). The app's own AI answers inside this very request. Each tap costs one of the person's daily free share
//      (supabase/tx/ai_share_20261230.sql, public.ai_share_take); when it did not work, the tap is given back.
//   2. BIG: pictures, videos, voices, many texts at once. That is the person's OWN assistant, over the connection they made once
//      (supabase/functions/studio-mcp). The request ends at once with 202 {waiting}: the ask is written down (public.studio_ai_asks), the
//      phone watches (studio-mcp ask_state) and sends the very same request again when the answer is in.
// When road 1 cannot (the share is used up, the AI is busy, it cannot read the video) and an assistant is connected, road 2 takes over by
// itself. Nobody connected: the request says plainly what is the matter (share_used / busy / unreadable), never "connect first".
// `keep` is what the function fetched before it asked (a video's caption, its play count), so the second time nothing is fetched again.
// The key stays on the server; what was asked and answered is never logged.
//
// This file is the original; scripts/sync-helper.cjs copies it into every function that uses it (a function is deployed with its own
// folder only). tests/studio-own-ai-20261230.test.cjs keeps the copies the same.
type HRow = Record<string, unknown>;
type HFile = { b64?: string; bytes?: Uint8Array; mime: string; name: string; what: string };
type HSpec = { kind: string; place: string; prompt: string; schema: unknown; lang?: string; files?: HFile[]; links?: { url: string; what: string }[]; out?: { name: string; mime: string[] }; keep?: HRow; quick?: boolean | HFast; wait?: boolean };
/* `wait`: the job may lie there although nobody is connected; the person takes its address to their assistant themselves (studio/pack.js) */
/* how the app's own AI is asked: its own words for it (it gets the video itself, not a link to open), the seconds of a video, room for the
   answer, how free it may write, `smart`: the bigger models first (texts), `ms`: how long one model may take, `all`: how long all of
   them together */
type HFast = { prompt?: string; from?: number; to?: number; max?: number; temp?: number; smart?: boolean; ms?: number; all?: number; models?: string[] };
type HStep = { id: string; step: string; state: string; answer?: HRow | null; keep?: HRow | null; why?: string | null };

const H_UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const H_OPEN = 12 /* asks of one person that may be open at a time */, H_DAY = 400 /* and in one day */, H_BUCKET = "studio-assistant";
const hEnv = (k: string) => Deno.env.get(k) || "";
const hHead = () => ({ apikey: hEnv("SUPABASE_SERVICE_ROLE_KEY"), Authorization: "Bearer " + hEnv("SUPABASE_SERVICE_ROLE_KEY") });
async function hRpc(fn: string, args: HRow): Promise<HRow> {
  const r = await fetch(hEnv("SUPABASE_URL") + "/rest/v1/rpc/" + fn, { method: "POST", headers: { ...hHead(), "Content-Type": "application/json" }, body: JSON.stringify(args) });
  if (!r.ok) { await r.body?.cancel(); throw new Error("ai_failed"); }
  return await r.json() as HRow;
}

/* what an ask is called, in the person's language: on their phone when it is ready, and for the assistant */
const H_NAME: Record<string, [string, string, string]> = {
  write: ["Your texts", "Deine Texte", "Tus textos"], words: ["The words of the video", "Die Worte des Videos", "Las palabras del vídeo"], translate: ["The translation", "Die Übersetzung", "La traducción"],
  remix: ["Your text, in your words", "Dein Text, in deinen Worten", "Tu texto, con tus palabras"], style: ["Your text in their style", "Dein Text in diesem Stil", "Tu texto en ese estilo"], transcribe: ["The words of your recording", "Die Worte deiner Aufnahme", "Las palabras de tu grabación"],
  edit: ["Your cut", "Dein Schnitt", "Tu corte"], fill: ["How the video is built", "Wie das Video gebaut ist", "Cómo está hecho el vídeo"], food: ["What is on your photo", "Was auf deinem Foto ist", "Lo que hay en tu foto"],
  script: ["Your script", "Dein Skript", "Tu guion"], hook: ["Your first line", "Deine erste Zeile", "Tu primera frase"], voice: ["The voice of your video", "Die Stimme deines Videos", "La voz de tu vídeo"], question: ["The answer to your question", "Die Antwort auf deine Frage", "La respuesta a tu pregunta"], listen: ["The words of a saved video", "Die Worte eines gespeicherten Videos", "Las palabras de un vídeo guardado"],
  pack: ["Your texts for the camera", "Deine Texte für die Kamera", "Tus textos para la cámara"],
  talk: ["How you talk", "Wie du redest", "Cómo hablas"],
  sheet: ["Your character sheet", "Dein Charakterblatt", "Tu hoja de personaje"],
  find: ["The missing texts of your videos", "Die fehlenden Texte deiner Videos", "Los textos que faltan de tus vídeos"],
};
export const hName = (kind: string, ui: unknown): string => (H_NAME[kind] || H_NAME.write)[ui === "de" ? 1 : ui === "es" ? 2 : 0];
/* the request ends here with this answer: helperStop() finds it in a catch, whatever threw it */
export class HelperStop extends Error {
  status: number; body: HRow;
  constructor(status: number, body: HRow) { super(String(body.error || "waiting")); this.name = "HelperStop"; this.status = status; this.body = body; }
}
export const helperStop = (e: unknown): HelperStop | null => e && typeof e === "object" && (e as Error).name === "HelperStop" ? e as HelperStop : null;

/* the shape of the answer as every assistant knows it (JSON Schema, small letters) */
export function hFormat(sch: unknown): HRow {
  const x = (sch && typeof sch === "object" ? sch : {}) as HRow, o: HRow = {};
  if (typeof x.type === "string") o.type = x.type.toLowerCase();
  if (Array.isArray(x.enum)) o.enum = x.enum;
  if (typeof x.description === "string") o.description = x.description;
  if (x.items) o.items = hFormat(x.items);
  if (x.properties && typeof x.properties === "object") { const p: HRow = {}; for (const [k, v] of Object.entries(x.properties as HRow)) p[k] = hFormat(v); o.properties = p; }
  if (Array.isArray(x.required)) o.required = x.required;
  return o;
}
const hBytes = (f: HFile): Uint8Array => { if (f.bytes) return f.bytes; const s = atob(f.b64 || ""), b = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i); return b; };
async function hPut(path: string, f: HFile): Promise<boolean> {
  const r = await fetch(hEnv("SUPABASE_URL") + "/storage/v1/object/" + H_BUCKET + "/" + path, { method: "POST", headers: { ...hHead(), "Content-Type": f.mime, "x-upsert": "true" }, body: hBytes(f) as BodyInit });
  await r.body?.cancel(); return r.ok;
}
async function hDrop(paths: unknown): Promise<void> {
  const l = (Array.isArray(paths) ? paths : []).filter((p) => typeof p === "string"); if (!l.length) return;
  try { const r = await fetch(hEnv("SUPABASE_URL") + "/storage/v1/object/" + H_BUCKET, { method: "DELETE", headers: { ...hHead(), "Content-Type": "application/json" }, body: JSON.stringify({ prefixes: l }) }); await r.body?.cancel(); } catch (_e) { /* the next one takes them */ }
}
/* an assistant that has an incoming address is knocked at: an empty note that there is work, nothing about what. The address was
   checked when it was given (studio-mcp), no answer of it is read and no redirect is followed. */
function hKnock(url: unknown): void {
  if (typeof url !== "string" || !/^https:\/\//.test(url)) return;
  const p = fetch(url, { method: "POST", redirect: "manual", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ event: "studio_work" }), signal: AbortSignal.timeout(4000) }).then((r) => r.body?.cancel()).catch(() => undefined);
  const er = (globalThis as HRow).EdgeRuntime as { waitUntil?: (p: Promise<unknown>) => void } | undefined; if (er && typeof er.waitUntil === "function") er.waitUntil(p);
}

/* ---------- road 1: the app's own AI ---------- */
const H_FAST = new Set(["words", "transcribe", "edit", "translate", "remix", "style", "fill", "food", "hook", "script", "question"]);
const hList = (v: string) => v.split(",").map((x) => x.trim()).filter(Boolean);
export const hLite = (): string[] => hList(hEnv("GEMINI_MODEL") || "gemini-3.5-flash-lite,gemini-3.1-flash-lite,gemini-2.5-flash-lite");
const hSmart = (): string[] => Array.from(new Set(hList(hEnv("GEMINI_WRITE_MODEL") || "gemini-3.5-flash,gemini-3-flash,gemini-2.5-flash").concat(hLite())));
export type HQuick = { ok: true; text: string; json: HRow | null; cut: boolean } | { ok: false; kind: "quota" | "unreadable" | "slow" | "fail"; daily: boolean; wait: number; msg: string };
export const hKey = (): string => hEnv("GEMINI_API_KEY");
const H_NOTHINK = new Set<string>();
/* the same shape as the app's own AI knows it (capital letters) */
export function hShape(sch: unknown): HRow {
  const x = (sch && typeof sch === "object" ? sch : {}) as HRow, o: HRow = { ...x };
  if (typeof x.type === "string") o.type = x.type.toUpperCase();
  if (x.items) o.items = hShape(x.items);
  if (x.properties && typeof x.properties === "object") { const p: HRow = {}; for (const [k, v] of Object.entries(x.properties as HRow)) p[k] = hShape(v); o.properties = p; }
  return o;
}
const hB64 = (f: HFile): string => { if (f.b64) return f.b64; const b = f.bytes || new Uint8Array(); let s = ""; for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode(...b.subarray(i, i + 0x8000)); return btoa(s); };
/* one question, one answer. Every model has a free number of its own: one that is used up (429), gone, slow or broken hands over to the next. */
export async function hQuick(o: { prompt: string; schema?: unknown; files?: HFile[]; links?: { url: string }[]; q?: HFast }): Promise<HQuick> {
  const key = hKey(), q = o.q || {}, no = (kind: "quota" | "unreadable" | "slow" | "fail", msg: string, daily = false, wait = 60_000): HQuick => ({ ok: false, kind, daily, wait, msg });
  if (!key) return no("fail", "no key");
  const yt = (o.links || []).filter((l) => /^https:\/\/(www\.)?youtube\.com\/watch\?v=[\w-]{11}$/.test(l.url)); if ((o.links || []).length !== yt.length) return no("fail", "link");
  const parts: HRow[] = yt.map((l) => ({ fileData: { fileUri: l.url }, ...(q.to ? { videoMetadata: { startOffset: (q.from || 0) + "s", endOffset: q.to + "s" } } : {}) }));
  for (const f of o.files || []) parts.push({ inlineData: { mimeType: f.mime, data: hB64(f) } });
  parts.push({ text: q.prompt || o.prompt });
  const t0 = Date.now(), all = q.all || 125_000; let last = no("fail", "no model"), lim: HQuick | null = null;
  for (const model of q.models || (q.smart ? hSmart() : hLite())) {
    for (let again = 0; again < 2; again++) {
      const left = all - (Date.now() - t0); if (left < 8_000) return lim || last;
      const gc: HRow = { temperature: q.temp ?? 0.2, maxOutputTokens: q.max || 8192, ...(o.schema ? { responseMimeType: "application/json", responseSchema: hShape(o.schema) } : {}), ...(yt.length ? { mediaResolution: "MEDIA_RESOLUTION_LOW" } : {}) };
      const think = q.smart && !/lite/.test(model) && !H_NOTHINK.has(model); if (think) gc.thinkingConfig = /^gemini-3/.test(model) ? { thinkingLevel: "low" } : { thinkingBudget: 1024 };
      let r: Response, t = "";
      try {
        r = await fetch("https://generativelanguage.googleapis.com/v1beta/models/" + encodeURIComponent(model) + ":generateContent", { signal: AbortSignal.timeout(Math.min(left, q.ms || 60_000)), method: "POST", headers: { "Content-Type": "application/json", "x-goog-api-key": key }, body: JSON.stringify({ contents: [{ role: "user", parts }], generationConfig: gc }) });
        t = await r.text();
      } catch (e) { last = no(/Timeout|Abort/.test(String((e as Error)?.name)) ? "slow" : "fail", "no answer"); break; }
      // deno-lint-ignore no-explicit-any
      let j: any = {}; try { j = JSON.parse(t); } catch (_e) { /* not JSON */ }
      const msg = String(j?.error?.message || "").slice(0, 300);
      if (r.status === 429) { const det = JSON.stringify(j?.error?.details || []), d = /"retryDelay":"(\d+(?:\.\d+)?)s"/.exec(det), day = /PerDay|per day|daily/i.test(det + " " + msg); if (!lim || !day) lim = no("quota", msg, day, d ? Math.ceil(Number(d[1]) + 2) * 1000 : 60_000); break; }
      if (r.status === 400 && think && /think|unknown name|invalid json|cannot find field/i.test(msg)) { H_NOTHINK.add(model); continue; }   /* the same model once more, without that wish */
      if (r.status === 404 || (r.status === 400 && /not found|not supported|unknown model/i.test(msg))) break;
      if (r.status === 400 || r.status === 403) { last = no("unreadable", msg); if (parts.length > 1) return last; break; }   /* the video or the file itself: another model does not see more */
      if (!r.ok) { last = no("fail", "error " + r.status); break; }
      const c = j?.candidates?.[0] || {};
      if (/SAFETY|RECITATION|PROHIBITED|BLOCKLIST/.test(String(c.finishReason || "") + String(j?.promptFeedback?.blockReason || ""))) { last = no("unreadable", "refused"); break; }
      const text = (Array.isArray(c?.content?.parts) ? c.content.parts : []).filter((p: { thought?: boolean }) => !p.thought).map((p: { text?: string }) => p.text || "").join("").trim(), cut = c.finishReason === "MAX_TOKENS";
      if (!o.schema) return { ok: true, text, json: null, cut };
      let v: unknown = null; try { v = JSON.parse(text.replace(/^```(?:json)?\s*|\s*```$/g, "")); } catch (_e) { /* cut off or no JSON */ }
      if (v && typeof v === "object" && !Array.isArray(v)) return { ok: true, text, json: v as HRow, cut };
      last = no(cut ? "slow" : "fail", cut ? "too long" : "no json"); break;
    }
  }
  return lim || last;
}
/* the daily share: one tap is one. {ok, why?: "mine" | "all" | "off", left, of, until, member}. No answer from the database: the tap goes on. */
export async function hTake(uid: string, kind: string): Promise<HRow> { try { return await hRpc("ai_share_take", { p_uid: uid, p_kind: kind }); } catch (_e) { return { ok: true, free: true }; } }
export async function hGive(uid: string, kind: string): Promise<HRow> { try { return await hRpc("ai_share_give", { p_uid: uid, p_kind: kind }); } catch (_e) { return {}; } }

export type Helper = {
  /* this very tap was here before: nothing is counted or fetched twice */
  known: boolean;
  keep: (step: string) => HRow | null;
  /* the answer, or the request ends: 202 waiting; 428 connect_first (big things, nobody connected); 429 share_used {why, of, left, until,
     member} / busy / helper_full / helper_day; 422 unreadable; 502 helper_failed / ai_failed */
  ask: (step: string, o: HSpec) => Promise<HRow>;
};
export async function helper(uid: string, ask: unknown, ui: unknown = "en"): Promise<Helper> {
  if (!H_UUID.test(uid)) throw new HelperStop(401, { error: "sign_in" });
  /* a request without a name (an app version from before 30 Dec 2026) still gets the instant things */
  const name = typeof ask === "string" && H_UUID.test(ask) ? ask : "", st = name ? await hRpc("studio_ask_state", { p_uid: uid, p_ask: name, p_seen: true, p_full: true }) : {};
  const steps = (Array.isArray(st.asks) ? st.asks : []) as HStep[], line = (st.line || {}) as HRow;
  /* keep.show is what the page may show while it waits (the plan of the texts, the parts that are done) */
  const wait = (s: HStep) => new HelperStop(202, { waiting: true, ask: name, step: s.step, state: s.state, ...(s.keep && s.keep.show ? { show: s.keep.show } : {}) });
  const open = steps.find((s) => s.state === "queued" || s.state === "working"); if (open) throw wait(open);
  let paid = false;   /* one tap is one, however many questions it takes */
  /* road 1: the answer, or why not */
  const fast = async (o: HSpec): Promise<HRow | HelperStop> => {
    if (!paid) { const t = await hTake(uid, o.kind); if (t.ok !== true) return new HelperStop(429, { error: "share_used", why: t.why, of: t.of, left: t.left, until: t.until, member: t.member }); }
    const r = await hQuick({ prompt: o.prompt, schema: o.schema, files: o.files, links: o.links, q: typeof o.quick === "object" ? o.quick : {} });
    if (r.ok && r.json) { paid = true; return r.json; }
    if (!paid) await hGive(uid, o.kind);
    const kind = (r as { kind?: string }).kind || "fail"; console.error("quick", o.kind, kind);
    return kind === "quota" ? new HelperStop(429, { error: "busy" }) : kind === "unreadable" ? new HelperStop(422, { error: "unreadable" }) : new HelperStop(502, { error: "ai_failed" });
  };
  return {
    known: steps.length > 0,
    keep: (step) => { const s = steps.find((x) => x.step === step); return s && s.keep && typeof s.keep === "object" ? s.keep : null; },
    ask: async (step, o) => {
      const had = steps.find((x) => x.step === step);
      if (had && had.state === "done" && had.answer && typeof had.answer === "object") return had.answer;
      if (had) throw new HelperStop(502, { error: had.state === "stopped" ? "stopped" : "helper_failed", why: String(had.why || "") });
      if (hKey() && o.quick !== false && (o.quick || H_FAST.has(o.kind))) {   /* no key set up: road 2 only */
        const a = await fast(o); if (!(a instanceof HelperStop)) return a;
        if (line.on !== true || !name) throw a;   /* else the person's own assistant takes over */
      }
      if (!name) throw new HelperStop(409, { error: "app_old" });   /* it loads the new version when it is opened again */
      if (line.on !== true && o.wait !== true) throw new HelperStop(428, { error: "connect_first" });
      const files: HRow[] = [];
      for (const [i, f] of (o.files || []).entries()) {
        const path = uid + "/asks/" + name + "/" + step + "-" + i + "-" + f.name;
        if (!(await hPut(path, f))) throw new HelperStop(502, { error: "ai_failed" });
        files.push({ path, mime: f.mime, name: f.name, what: f.what });
      }
      const r = await hRpc("studio_ask_put", { p_uid: uid, p_ask: name, p_step: step, p_kind: o.kind, p_place: o.place, p_title: hName(o.kind, ui), p_open: H_OPEN, p_day: H_DAY, p_keep: o.keep || null,
        p_body: { prompt: o.prompt, format: hFormat(o.schema), ...(o.wait === true ? { wait: true } : {}), ...(o.lang ? { lang: o.lang } : {}), ...(files.length ? { files } : {}), ...(o.out ? { out: { path: uid + "/asks/" + name + "/" + step + "-out-" + o.out.name, mime: o.out.mime } } : {}), ...(o.links && o.links.length ? { links: o.links } : {}) } });
      await hDrop(r.old);
      if (r.error) {
        await hDrop(files.map((f) => f.path));
        throw new HelperStop(r.error === "connect" ? 428 : r.error === "bad" ? 502 : 429, { error: r.error === "connect" ? "connect_first" : r.error === "full" ? "helper_full" : r.error === "day" ? "helper_day" : "ai_failed" });
      }
      if (r.state === "done" && r.answer && typeof r.answer === "object") return r.answer as HRow;   /* two requests with one name: the other one was quicker */
      hKnock(r.wake);
      throw wait({ ...(r as unknown as HStep), keep: o.keep || null });
    },
  };
}
