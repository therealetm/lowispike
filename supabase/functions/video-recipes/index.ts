// LOWiSPIKE · video-recipes: cooking videos the owner had written down become recipes people can cook (30 Dec 2026).
// The owner: "the recipes that we have in there are important to our community ... Or maybe we extract it and then put it into like a
// things to cook, you know, things you can cook that are insulin friendly." Rules and gates: rules.ts. Tables, the public list
// (video_recipes_list) and the minute job: supabase/tx/video_recipes_20261230.sql.
//   POST {action:"tick"} + x-tick   the minute job only (the same key as the transcription queue, tx_cfg.tick): ONE video a run
// One video = one text call to the app's own Google key; it waits when the transcription queue has to wait for Google's free limit,
// stops by itself when every video is done, tries a video at most 3 times and never makes more than DAY calls a day.
// Nothing here is logged beyond a row's number and a short reason.
import { again, judge, prompt, SCHEMA, SCHEMA2, short } from "./rules.ts";
const SB = Deno.env.get("SUPABASE_URL")!, SR = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, ANON = Deno.env.get("SUPABASE_ANON_KEY")!;
const MODELS = (Deno.env.get("GEMINI_MODEL") || "gemini-3.5-flash-lite,gemini-3.1-flash-lite,gemini-2.5-flash-lite").split(",").map((s) => s.trim()).filter(Boolean);
const TRIES = 3, DAY = 200;
const out = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });

async function db(path: string, init: { method?: string; body?: unknown; prefer?: string } = {}) {
  const r = await fetch(SB + "/rest/v1/" + path, { method: init.method || "GET", headers: { apikey: SR, Authorization: "Bearer " + SR, "Content-Type": "application/json", Prefer: init.prefer || "return=representation" }, body: init.body === undefined ? undefined : JSON.stringify(init.body) });
  const t = await r.text(); if (!r.ok) throw new Error("db " + r.status);
  return t ? JSON.parse(t) : null;
}
const patch = (item: number, b: Record<string, unknown>) => db("video_recipes?item=eq." + item, { method: "PATCH", body: b, prefer: "return=minimal" });

type Ans = { ok: true; j: unknown } | { ok: false; wait: number };
async function ask(text: string, schema: unknown): Promise<Ans> {
  const key = Deno.env.get("GEMINI_API_KEY") || ""; if (!key) return { ok: false, wait: 0 };
  for (const model of MODELS) {
    const r = await fetch("https://generativelanguage.googleapis.com/v1beta/models/" + encodeURIComponent(model) + ":generateContent", { signal: AbortSignal.timeout(90_000), method: "POST", headers: { "Content-Type": "application/json", "x-goog-api-key": key },
      body: JSON.stringify({ contents: [{ role: "user", parts: [{ text }] }], generationConfig: { temperature: 0.2, maxOutputTokens: 6000, responseMimeType: "application/json", responseSchema: schema } }) });
    if (r.status === 404) { await r.body?.cancel(); continue; }
    if (r.status === 429) { await r.body?.cancel(); return { ok: false, wait: 30 * 60_000 }; }
    if (!r.ok) { await r.body?.cancel(); return { ok: false, wait: 0 }; }
    const a = await r.json(), t = (a?.candidates?.[0]?.content?.parts || []).map((p: { text?: string }) => p.text || "").join("");
    try { return { ok: true, j: JSON.parse(t) }; } catch (_e) { return { ok: false, wait: 0 }; }
  }
  return { ok: false, wait: 0 };
}
/* the dish's still, kept in our own storage by tiktok-meta (it never expires there); none is fine, the app then draws the dish */
async function cover(url: string): Promise<{ thumb: string; handle: string }> {
  try {
    const r = await fetch(SB + "/functions/v1/tiktok-meta", { signal: AbortSignal.timeout(30_000), method: "POST", headers: { "Content-Type": "application/json", apikey: ANON, Authorization: "Bearer " + ANON }, body: JSON.stringify({ url }) });
    const m = (r.ok ? await r.json() : {})?.meta || {}, th = String(m.thumb || "");
    return { thumb: th.startsWith(SB + "/storage/v1/object/public/media/tiktok/") ? th : "", handle: String(m.handle || "").replace(/^@/, "").toLowerCase().slice(0, 60) };
  } catch (_e) { return { thumb: "", handle: "" }; }
}
async function run() {
  const cfg = (await db("tx_cfg?id=eq.1&select=wait_until"))?.[0];
  if (cfg?.wait_until && Date.parse(cfg.wait_until) > Date.now()) return;
  const now = new Date().toISOString();
  const row = (await db("video_recipes?state=eq.new&tries=lt." + TRIES + "&next_at=lt." + encodeURIComponent(now) + "&order=tries.asc,item.asc&limit=1"))?.[0]; if (!row) return;
  const today = await db("video_recipes?asked_at=gte." + now.slice(0, 10) + "&select=item"); if (today.length >= DAY) return;
  await patch(row.item, { tries: row.tries + 1, asked_at: now, next_at: new Date(Date.now() + 5 * 60_000).toISOString() });   /* counted first: a run that dies has used one try, and the next run takes another video */
  const it = (await db("tx_items?id=eq." + row.item + "&select=text"))?.[0];
  if (!it || !it.text) return void await patch(row.item, { state: "no", why: "no words" });
  const a = await ask(prompt(it.text), SCHEMA);
  if (!a.ok) {
    if (a.wait) await patch(row.item, { tries: row.tries, next_at: new Date(Date.now() + a.wait).toISOString() });   /* Google's limit is not the video's fault */
    else if (row.tries + 1 >= TRIES) await patch(row.item, { state: "no", why: "no answer" });
    return;
  }
  let v = judge(a.j);
  if (v.state === "no" && short(v.why)) { const en = (a.j as { en?: unknown }).en, f = await ask(again(en), SCHEMA2); if (f.ok) v = judge({ ...(f.j as Record<string, unknown>), food: true, en }); }
  if (v.state === "no") return void await patch(row.item, { state: "no", why: v.why });
  const c = await cover(row.url);
  await patch(row.item, { state: "ok", why: "", rec: v.rec, thumb: c.thumb, creator: row.creator || c.handle, made_at: new Date().toISOString() });
}
Deno.serve(async (req) => {
  if (req.method !== "POST") return out(405, { error: "method" });
  let b: { action?: string } = {}; try { b = await req.json(); } catch (_e) { return out(400, { error: "bad_request" }); }
  try {
    const cfg = (await db("tx_cfg?id=eq.1&select=tick"))?.[0];
    if (b.action !== "tick" || !cfg?.tick || req.headers.get("x-tick") !== cfg.tick) return out(403, { error: "no" });
    const p = run().catch((e) => console.error("video-recipes", String((e as Error)?.message || e).slice(0, 60)));
    const w = (globalThis as { EdgeRuntime?: { waitUntil?: (p: Promise<unknown>) => void } }).EdgeRuntime; if (w?.waitUntil) w.waitUntil(p); else await p;
    return out(200, { ok: true });
  } catch (_e) { return out(500, { error: "server" }); }
});
