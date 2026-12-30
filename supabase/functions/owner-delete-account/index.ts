// LOWiSPIKE owner-delete-account (Oct 18, 2026; rebuilt Oct 26, 2026)
// Why: the admin deletes accounts for good. Oct 26, 2026 Emmanuel: "I removed it, and it's still there. This should be
// deleting their accounts. Fix it." The Community person card's ADMIN button (community-remove.js) and the owner tool
// (owner-admin.js) both call this after the admin confirmed.
//   POST { ids: string[] (1-50 user ids), confirm: "DELETE" }   Authorization: Bearer <the admin's own access token>
//   -> 200 { deleted: string[], failed: [{ id, reason }], media_left }   (an id is in deleted only once the server deleted it)
//   -> 401 not_signed_in | 403 not_owner | 400 confirm/ids
// Who may call it: only a user listed in public.app_admins. Each delete runs public.community_delete_account WITH THE
// CALLER'S OWN TOKEN, so the database checks again who is asking (auth.uid(): admins only, never yourself, never another
// admin, rate limited) and deletes the login and every row in ONE transaction (public.lowi_delete_account), plus a tombstone
// in public.community_deleted so every phone hides the person from its caches too. Only after that committed are their
// photo and video files removed with the service role (best effort, retried once). The service role key stays inside this
// function (Supabase injects SUPABASE_URL, SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY); it is never sent to the app.
// SQL: supabase/proposals/admin_delete_account_20261026.sql
// Deploy: supabase functions deploy owner-delete-account --project-ref vnfwmifmsfecascwaody --use-api
import { createClient } from "npm:@supabase/supabase-js@2";

const MAX_IDS = 50;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
// capacitor://localhost is the origin of the bundled iPhone app (Capacitor iOS shell, branch app-store-prep).
const ORIGINS = [/^https:\/\/therealetm\.github\.io$/, /^https:\/\/(www\.)?lowispike\.com$/, /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/, /^capacitor:\/\/localhost$/];
const URL_ = Deno.env.get("SUPABASE_URL")!;
const ANON = Deno.env.get("SUPABASE_ANON_KEY")!;

const admin = createClient(URL_, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
  auth: { persistSession: false, autoRefreshToken: false },
});

function cors(req: Request): Record<string, string> {
  const o = req.headers.get("origin") || "";
  const ok = ORIGINS.some((r) => r.test(o));
  return {
    "Access-Control-Allow-Origin": ok ? o : "https://therealetm.github.io",
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Vary": "Origin",
    "Cache-Control": "no-store",
  };
}
function out(req: Request, status: number, body: unknown) {
  return new Response(JSON.stringify(body), { status, headers: { ...cors(req), "Content-Type": "application/json" } });
}

// files go only after the account is gone; a failure here can't half-delete the account, it only leaves files behind
async function removeMedia(paths: string[]): Promise<number> {
  let left = 0;
  for (let i = 0; i < paths.length; i += 100) {
    const part = paths.slice(i, i + 100);
    let { error } = await admin.storage.from("media").remove(part);
    if (error) ({ error } = await admin.storage.from("media").remove(part));
    if (error) left += part.length;
  }
  return left;
}

// 29 Dec 2026: the person's own AI videos, the photos of themselves and the sample of their voice lie in the private store
// studio-assistant under <their id>/ (supabase/functions/studio-mcp). Rows go with the login by cascade, files do not: they go here.
async function studioFiles(dir: string, deep = 0): Promise<string[]> {
  const found: string[] = [];
  for (let at = 0; at < 5000; at += 100) {
    const { data, error } = await admin.storage.from("studio-assistant").list(dir, { limit: 100, offset: at });
    if (error || !data) break;
    for (const f of data) { if (f.id) found.push(dir + "/" + f.name); else if (deep < 3) found.push(...await studioFiles(dir + "/" + f.name, deep + 1)); }
    if (data.length < 100) break;
  }
  return found;
}
async function removeStudio(uid: string): Promise<number> {
  if (!/^[0-9a-f-]{36}$/i.test(uid)) return 0;
  const all = await studioFiles(uid); let left = 0;
  for (let i = 0; i < all.length; i += 100) {
    const part = all.slice(i, i + 100);
    let { error } = await admin.storage.from("studio-assistant").remove(part);
    if (error) ({ error } = await admin.storage.from("studio-assistant").remove(part));
    if (error) left += part.length;
  }
  return left;
}

// 30 Dec 2026: a monthly membership of the Creator Studio ends with the account. Before, the account went and the payment went on, with
// nobody left who could sign in and stop it. It is set to end with the month that is paid already (no further payment), BEFORE anything
// is deleted; when Stripe does not answer and this person has ever paid, nothing is deleted and they are told to try again.
// Someone who never paid is never held up by Stripe. The same lines are in delete-my-account and owner-delete-account.
async function stopPaying(uid: string, everPaid: boolean): Promise<boolean> {
  const key = Deno.env.get("STRIPE_SECRET_KEY") || ""; if (!key || !/^[0-9a-f-]{36}$/i.test(uid)) return !everPaid;
  const ask = async (path: string, form?: Record<string, string>) => {
    const r = await fetch("https://api.stripe.com/v1/" + path, form ? { method: "POST", headers: { Authorization: "Bearer " + key, "Content-Type": "application/x-www-form-urlencoded" }, body: new URLSearchParams(form) } : { headers: { Authorization: "Bearer " + key } });
    return await r.json();
  };
  const mine = (d: unknown) => (Array.isArray(d) ? d : []).filter((x) => x?.metadata?.uid === uid && ["active", "trialing", "past_due", "unpaid"].includes(String(x.status)));
  try {
    const s = await ask("subscriptions/search?limit=100&query=" + encodeURIComponent("metadata['uid']:'" + uid + "'"));
    let subs = mine(s?.data);
    if (!subs.length) {   // search runs a minute behind a new payment and is not offered everywhere: the list too
      const pages = Array.isArray(s?.data) ? 1 : 30; let after = "";
      for (let page = 0; page < pages && !subs.length; page++) {
        const l = await ask("subscriptions?limit=100" + (after ? "&starting_after=" + encodeURIComponent(after) : "")); if (!Array.isArray(l?.data)) return !everPaid;
        subs = mine(l.data); if (!l.has_more || !l.data.length) break; after = l.data[l.data.length - 1].id;
      }
    }
    for (const x of subs) { if (x.cancel_at_period_end === true) continue; const r = await ask("subscriptions/" + x.id, { cancel_at_period_end: "true" }); if (r?.cancel_at_period_end !== true) return false; }
    return true;
  } catch { return !everPaid; }
}

function reasonOf(msg: string): string {
  for (const r of ["not_admin", "not_yourself", "target_is_admin", "rate_limited", "owner"]) if (msg.includes(r)) return r;
  return "db";
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors(req) });
  if (req.method !== "POST") return out(req, 405, { error: "method" });

  const jwt = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
  const { data: who } = jwt ? await admin.auth.getUser(jwt) : { data: null };
  const me = who && who.user;
  if (!me) return out(req, 401, { error: "not_signed_in" });

  const { data: owners, error: ownErr } = await admin.from("app_admins").select("user_id");
  if (ownErr) return out(req, 503, { error: "owner_setup_missing" });
  const ownerIds = new Set((owners || []).map((r: { user_id: string }) => r.user_id));
  if (!ownerIds.has(me.id)) return out(req, 403, { error: "not_owner" });

  let body: { ids?: unknown; confirm?: unknown } = {};
  try { body = await req.json(); } catch { /* empty body */ }
  if (body.confirm !== "DELETE") return out(req, 400, { error: "confirm" });
  const ids = Array.isArray(body.ids) ? [...new Set(body.ids.filter((x) => typeof x === "string" && UUID.test(x)))] as string[] : [];
  if (!ids.length || ids.length > MAX_IDS) return out(req, 400, { error: "ids" });

  // the database call runs as the admin (their token), so auth.uid() and the guard in SQL see who is asking
  const asCaller = createClient(URL_, ANON, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { headers: { Authorization: `Bearer ${jwt}` } },
  });

  const deleted: string[] = [];
  const failed: Array<{ id: string; reason: string }> = [];
  let mediaLeft = 0;
  for (const id of ids) {
    if (id === me.id) { failed.push({ id, reason: "not_yourself" }); continue; }
    if (ownerIds.has(id)) { failed.push({ id, reason: "target_is_admin" }); continue; }
    const { data: them } = await admin.auth.admin.getUserById(id);
    if (!(await stopPaying(id, !!them?.user?.app_metadata?.lowi_member_until))) { failed.push({ id, reason: "payment" }); continue; }
    const { data, error } = await asCaller.rpc("community_delete_account", { target: id });
    if (error) { failed.push({ id, reason: reasonOf(error.message || "") }); continue; }
    deleted.push(id); // deleted now, or already gone (data.gone): either way the account no longer exists
    const media: string[] = Array.isArray(data && data.media) ? data.media.filter((p: unknown) => typeof p === "string") : [];
    try { mediaLeft += await removeMedia(media); } catch { mediaLeft += media.length; }
    try { mediaLeft += await removeStudio(id); } catch { mediaLeft += 1; }
  }
  return out(req, 200, { deleted, failed, media_left: mediaLeft });
});
