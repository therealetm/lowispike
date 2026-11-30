/* legacy-notify (29 Nov 2026, Tree of Life): the phone messages around someone's last words. No secrets ever leave here.
   - POST {a:"report", tok, owner}: a keeper just reported the owner's passing (rpc legacy_report). The owner's phones get one
     urgent push: "<keeper> told LOWiSPIKE you passed away. If that's wrong, open the app and tap I'm still here." Once per report.
   - POST {a:"tick"} (pg_cron every hour; harmless for anyone else: every step is once only): a reminder to the owner after 1 day
     and 5 days of an open report, and when the words open, one push to each app account in the owner's tree.
   - POST {a:"ask", tok, to} (30 Nov 2026): the asker added `to` to their family tree; one push asks them to join trees.
   Pushes use the n1_push subscriptions of each account (the same rows n1-push keeps), in that phone's language. */
import { push, type Row } from "../n1-push/logic.ts";

const URL0 = Deno.env.get("SUPABASE_URL")!, SRK = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const JWK = JSON.parse(Deno.env.get("N1_VAPID_JWK") || "{}"), PUB = Deno.env.get("N1_VAPID_PUB") || "";
const SUBJ = "https://therealetm.github.io/lowispike/";
const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "content-type, apikey, authorization, x-client-info", "Access-Control-Allow-Methods": "POST, OPTIONS" };
const J = (o: unknown, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { ...CORS, "Content-Type": "application/json" } });
const H = { apikey: SRK, Authorization: "Bearer " + SRK, "Content-Type": "application/json" };
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function db(path: string, init: RequestInit = {}) {
  const r = await fetch(URL0 + path, { ...init, headers: { ...H, ...(init.headers || {}) } });
  const t = await r.text(); if (!r.ok) throw new Error("db " + r.status + " " + t.slice(0, 200));
  return t ? JSON.parse(t) : null;
}
async function who(tok: unknown): Promise<string | null> {
  if (typeof tok !== "string" || tok.length < 20 || tok.length > 4000) return null;
  try { const r = await fetch(URL0 + "/auth/v1/user", { headers: { apikey: SRK, Authorization: "Bearer " + tok } }); if (!r.ok) return null; const u = await r.json(); return u && UUID.test(u.id) ? u.id : null; } catch (_e) { return null; }
}
const nameOf = (s: unknown) => (typeof s === "string" ? s.replace(/[\u0000-\u001f<>]/g, "").trim().slice(0, 24) : "") || "?";
type L = "en" | "de" | "es";
const lg = (r: Row): L => { const l = String(r.lang || "en").slice(0, 2); return l === "de" || l === "es" ? l : "en"; };
const W = {
  claim: { en: ["Are you still here?", "{n} told LOWiSPIKE that you passed away. If that's wrong, open the app and tap I'm still here."], de: ["Bist du noch da?", "{n} hat LOWiSPIKE gesagt, dass du gestorben bist. Wenn das nicht stimmt, öffne die App und tipp auf Ich bin noch da."], es: ["¿Sigues aquí?", "{n} le dijo a LOWiSPIKE que falleciste. Si no es así, abre la app y toca Sigo aquí."] },
  remind: { en: ["Please tap I'm still here", "Your last words open on {d} unless you tap I'm still here in LOWiSPIKE."], de: ["Bitte tipp auf Ich bin noch da", "Deine letzten Worte öffnen sich am {d}, wenn du in LOWiSPIKE nicht auf Ich bin noch da tippst."], es: ["Toca Sigo aquí, por favor", "Tus últimas palabras se abren el {d} si no tocas Sigo aquí en LOWiSPIKE."] },
  ask: { en: ["{n} added you to the family tree", "Open LOWiSPIKE to join your trees. Then you both see each other's family."], de: ["{n} hat dich zum Familienbaum hinzugefügt", "Öffne LOWiSPIKE, um eure Bäume zu verbinden. Dann seht ihr beide die Familie des anderen."], es: ["{n} te añadió a su árbol familiar", "Abre LOWiSPIKE para unir vuestros árboles. Así los dos veis la familia del otro."] },
  open: { en: ["{n} left words for you", "Open LOWiSPIKE to read what {n} wanted you to know."], de: ["{n} hat dir Worte hinterlassen", "Öffne LOWiSPIKE und lies, was {n} dir sagen wollte."], es: ["{n} te dejó unas palabras", "Abre LOWiSPIKE para leer lo que {n} quería que supieras."] },
} as const;
const fill = (s: string, v: Record<string, string>) => s.replace(/\{(\w)\}/g, (_m, k) => v[k] ?? "");
function day(iso: string, l: L) { try { return new Date(iso).toLocaleDateString(l === "de" ? "de-DE" : l === "es" ? "es-ES" : "en-GB", { day: "numeric", month: "long" }); } catch (_e) { return iso.slice(0, 10); } }

async function tell(uid: string, k: keyof typeof W, v: Record<string, string>, ttl: number) {
  const rows: Row[] = await db("/rest/v1/n1_push?select=*&uid=eq." + uid + "&limit=10") || [];
  let sent = 0;
  for (const r of rows) {
    const l = lg(r), w = W[k][l], vv = { ...v, d: v.d ? day(v.d, l) : "" };
    try {
      const st = await push(r, { t: fill(w[0], vv), b: fill(w[1], vv), q: "tree", tag: "lowi-tree-" + k }, ttl, JWK, PUB, SUBJ, "high");
      if (st === 404 || st === 410) await db("/rest/v1/n1_push?endpoint=eq." + encodeURIComponent(r.endpoint), { method: "DELETE" });
      else if (st >= 200 && st < 300) sent++;
    } catch (_e) { /* next phone */ }
  }
  return sent;
}

async function report(b: Record<string, unknown>) {
  const me = await who(b.tok); if (!me) return J({ ok: false, err: "login" }, 401);
  const owner = String(b.owner || ""); if (!UUID.test(owner)) return J({ ok: false, err: "owner" }, 400);
  const c = await db("/rest/v1/legacy_claims?select=id&owner=eq." + owner + "&claimer=eq." + me + "&cancelled_at=is.null&pushed_at=is.null&limit=1");
  if (!c.length) return J({ ok: true, sent: 0, why: "none" });
  await db("/rest/v1/legacy_claims?id=eq." + c[0].id, { method: "PATCH", body: JSON.stringify({ pushed_at: new Date().toISOString() }) });
  const p = await db("/rest/v1/profiles?select=name&id=eq." + me);
  return J({ ok: true, sent: await tell(owner, "claim", { n: nameOf(p[0] && p[0].name) }, 7 * 86400) });
}

/* 30 Nov 2026: someone added an app member to their family tree and asked to join trees: one push to the asked person, once */
async function ask(b: Record<string, unknown>) {
  const me = await who(b.tok); if (!me) return J({ ok: false, err: "login" }, 401);
  const to = String(b.to || ""); if (!UUID.test(to)) return J({ ok: false, err: "to" }, 400);
  const l = await db("/rest/v1/life_tree_links?select=a&a=eq." + me + "&b=eq." + to + "&status=eq.asked&pushed_at=is.null&limit=1");
  if (!l.length) return J({ ok: true, sent: 0, why: "none" });
  await db("/rest/v1/life_tree_links?a=eq." + me + "&b=eq." + to, { method: "PATCH", body: JSON.stringify({ pushed_at: new Date().toISOString() }) });
  const p = await db("/rest/v1/profiles?select=name&id=eq." + me);
  return J({ ok: true, sent: await tell(to, "ask", { n: nameOf(p[0] && p[0].name) }, 7 * 86400) });
}

async function tick() {
  const now = Date.now();
  const open = await db("/rest/v1/legacy_claims?select=id,owner,claimer,created_at,remind_at,release_pushed_at&cancelled_at=is.null&order=created_at.asc&limit=500") || [];
  const owners = [...new Set(open.map((c: { owner: string }) => c.owner))] as string[];
  let reminded = 0, opened = 0;
  for (const o of owners) {
    const cs = open.filter((c: { owner: string }) => c.owner === o);
    const rel = await db("/rest/v1/rpc/legacy_release_at", { method: "POST", body: JSON.stringify({ o }) });
    if (!rel) continue;
    if (Date.parse(rel) <= now) {
      if (cs.some((c: { release_pushed_at: string | null }) => c.release_pushed_at)) continue;
      await db("/rest/v1/legacy_claims?owner=eq." + o + "&cancelled_at=is.null", { method: "PATCH", body: JSON.stringify({ release_pushed_at: new Date().toISOString() }) });
      const p = await db("/rest/v1/profiles?select=name&id=eq." + o), n = nameOf(p[0] && p[0].name);
      const ppl = await db("/rest/v1/life_tree?select=person&owner=eq." + o + "&person=not.is.null") || [];
      for (const x of ppl) opened += await tell(x.person, "open", { n }, 14 * 86400);
      continue;
    }
    /* reminders to the owner: 1 day and 5 days after the first open report */
    const first = Date.parse(cs[0].created_at), last = cs.map((c: { remind_at: string | null }) => c.remind_at ? Date.parse(c.remind_at) : 0).reduce((a: number, b: number) => Math.max(a, b), 0);
    const due = [first + 864e5, first + 5 * 864e5].filter(t => t <= now && t > last).length;
    if (due) {
      await db("/rest/v1/legacy_claims?owner=eq." + o + "&cancelled_at=is.null", { method: "PATCH", body: JSON.stringify({ remind_at: new Date().toISOString() }) });
      reminded += await tell(o, "remind", { d: rel }, 2 * 86400);
    }
  }
  return J({ ok: true, owners: owners.length, reminded, opened });
}

Deno.serve(async req => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return J({ ok: false }, 405);
  let b: Record<string, unknown> = {}; try { b = await req.json(); } catch (_e) { return J({ ok: false }, 400); }
  try {
    if (b.a === "report") return await report(b);
    if (b.a === "tick") return await tick();
    if (b.a === "ask") return await ask(b);
    return J({ ok: false, err: "action" }, 400);
  } catch (e) { return J({ ok: false, err: String((e as Error).message || e).slice(0, 120) }, 500); }
});
