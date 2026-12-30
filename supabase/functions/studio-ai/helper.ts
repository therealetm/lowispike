// COPY of supabase/functions/_shared/helper.ts (scripts/sync-helper.cjs). Change it there.
// 30 Dec 2026 (DECISIONS.md "the Creator Studio has no AI of its own"): the one way an action of the Creator Studio reaches an AI:
// the person's OWN assistant, over the connection they made once (supabase/functions/studio-mcp). There is no key, no provider and no
// other road in this file, so there is nothing to fall back to: nobody connected is 428 connect_first, and the page opens the connect screen.
//
// How one tap runs. The phone sends the request with a name of its own (`ask`, a uuid). The function asks here for an answer:
//   - it is not there yet: the ask is written down (public.studio_ai_asks) with everything the assistant needs, and the request ends at
//     once with 202 {waiting}. The phone watches (studio-mcp ask_state) and sends the very same request again when the answer is in.
//   - it is there: the request goes on exactly where the provider's answer used to come in, with the same cleaning and checks.
// `keep` is what the function fetched before it asked (a video's caption, its play count), so the second time nothing is fetched again.
//
// This file is the original; scripts/sync-helper.cjs copies it into every function that uses it (a function is deployed with its own
// folder only). tests/studio-own-ai-20261230.test.cjs keeps the copies the same.
type HRow = Record<string, unknown>;
type HFile = { b64?: string; bytes?: Uint8Array; mime: string; name: string; what: string };
type HSpec = { kind: string; place: string; prompt: string; schema: unknown; lang?: string; files?: HFile[]; links?: { url: string; what: string }[]; out?: { name: string; mime: string[] }; keep?: HRow };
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

export type Helper = {
  /* this very tap was here before: nothing is counted or fetched twice */
  known: boolean;
  keep: (step: string) => HRow | null;
  /* the answer, or the request ends (202 waiting, 428 connect_first, 429 helper_full / helper_day, 502 helper_failed) */
  ask: (step: string, o: HSpec) => Promise<HRow>;
};
export async function helper(uid: string, ask: unknown, ui: unknown = "en"): Promise<Helper> {
  if (!H_UUID.test(uid)) throw new HelperStop(401, { error: "sign_in" });
  if (typeof ask !== "string" || !H_UUID.test(ask)) throw new HelperStop(409, { error: "app_old" });   /* an app version from before this day: it loads the new one when it is opened again */
  const st = await hRpc("studio_ask_state", { p_uid: uid, p_ask: ask, p_seen: true, p_full: true });
  const steps = (Array.isArray(st.asks) ? st.asks : []) as HStep[], line = (st.line || {}) as HRow;
  /* keep.show is what the page may show while it waits (the plan of the texts, the parts that are done) */
  const wait = (s: HStep) => new HelperStop(202, { waiting: true, ask, step: s.step, state: s.state, ...(s.keep && s.keep.show ? { show: s.keep.show } : {}) });
  const open = steps.find((s) => s.state === "queued" || s.state === "working"); if (open) throw wait(open);
  return {
    known: steps.length > 0,
    keep: (step) => { const s = steps.find((x) => x.step === step); return s && s.keep && typeof s.keep === "object" ? s.keep : null; },
    ask: async (step, o) => {
      const had = steps.find((x) => x.step === step);
      if (had && had.state === "done" && had.answer && typeof had.answer === "object") return had.answer;
      if (had) throw new HelperStop(502, { error: had.state === "stopped" ? "stopped" : "helper_failed", why: String(had.why || "") });
      if (line.on !== true) throw new HelperStop(428, { error: "connect_first" });
      const files: HRow[] = [];
      for (const [i, f] of (o.files || []).entries()) {
        const path = uid + "/asks/" + ask + "/" + step + "-" + i + "-" + f.name;
        if (!(await hPut(path, f))) throw new HelperStop(502, { error: "ai_failed" });
        files.push({ path, mime: f.mime, name: f.name, what: f.what });
      }
      const r = await hRpc("studio_ask_put", { p_uid: uid, p_ask: ask, p_step: step, p_kind: o.kind, p_place: o.place, p_title: hName(o.kind, ui), p_open: H_OPEN, p_day: H_DAY, p_keep: o.keep || null,
        p_body: { prompt: o.prompt, format: hFormat(o.schema), ...(o.lang ? { lang: o.lang } : {}), ...(files.length ? { files } : {}), ...(o.out ? { out: { path: uid + "/asks/" + ask + "/" + step + "-out-" + o.out.name, mime: o.out.mime } } : {}), ...(o.links && o.links.length ? { links: o.links } : {}) } });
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
