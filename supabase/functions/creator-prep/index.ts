// creator-prep: the owner prepares a finished page for a creator in a real account and hands the account over (25 Dec 2026,
// DECISIONS.md "the owner prepares a creator's page and hands it over"). The owner: "I do everything for them, almost like web
// designers do everything for their clients ... and I need to be able to check that everything looks well." He signs in to the
// prepared account with a username and a password this function makes; she later sets her own e-mail and password.
//
// POST {action, ...}. Three kinds of caller:
//
// THE OWNER (Authorization: Bearer <his own app session>). The function asks the auth server whose session it is and then asks
// the DATABASE, with that same token, public.is_app_owner(). Nothing the client sends decides it. No token, a guest, a member:
// every one of these gets 403 {ok:false, why:"no"}, the same answer.
//   list                      -> {ok, preps:[{id, label, username, created_at, handle, public, state:"ready"|"link"|"handed", handed_at}]}
//   create {label, username, linktree?}
//                             -> {ok, id, label, username, password, links, pictures, why?}
//                                the password is in this ONE answer and nowhere else. The account gets its profiles row at once
//                                (name = label; the app would only make it at the first sign-in) and carries no test mark, so
//                                the page can be saved. With linktree ("linktr.ee/name", "@name", "name": page-import's own
//                                strict rule, Linktree only) that page is read ONCE, with the same files as the app's "Bring my
//                                links over", filed as if a person had ticked everything, its link pictures copied into the
//                                NEW account's folder, checked by page_kit_clean for that account and stored. links = buttons
//                                and network symbols now on the page, pictures = copied. When nothing could be brought over the
//                                account is made all the same and why says it in a word: limit · notfound · empty · redirect ·
//                                big · slow · fetch · kit (our check refused what was found) · notallowed · profile.
//                                {ok:false} why: name · username · link (not a Linktree name: nothing made) · taken ·
//                                full (20 not handed over) · limit (10 a day) · fail
//   newpass {id}              -> {ok, username, password}                 a fresh password when he lost it; the old one stops working
//   handover {id}             -> {ok, link}    https://lowispike.com/claim/#t=<token>; a new call replaces the old link
//   cancel {id}               -> {ok}          the open link stops working
//   remove {id}               -> {ok}          the prepared account and everything in it is deleted
//   find {q}                  -> {ok, people:[{id, name, handle, public, n, at}]}   members with a real sign-in, by name or link name (from 2 letters, at most 12)
//   page {id}                 -> {ok, id, name, handle, public, n, undo}             one of them as the page is now; n = links and networks on it
//   fill {id, from}           -> {ok, added:[names], n, pictures, over, name, handle, public, tree?}   links onto that person's page
//                                from: a Linktree address or links, one per line, with or without a name. {ok:false} why: nolink ·
//                                same (all of it is there already) · fullpage · tree_<why> (Linktree did not answer) · gone · keep · again · kit · fail
//   unfill {id}               -> {ok, n}       the page before the filling, only while the person has not changed it (why "changed")
//                                newpass, handover, cancel, remove: why "state" when the id is no prepared account or it was handed over
// ANYONE WHO HOLDS THE HAND-OVER LINK (no sign-in):
//   peek {t}                  -> {ok:true, name, handle, public}  or {ok:false}
//   claim {t, email, password}-> {ok:true}  or {ok:false, why}    why: link · email · password · taken · busy · limit · fail
//                                A link that never existed, was used, cancelled or replaced: the same {ok:false} / why "link".
// THE PREPARED ACCOUNT ITSELF (Bearer = its own session; "Make this account yours" in the app):
//   claim_self {email, password} -> {ok:true} or {ok:false, why}  why: no (403: the caller is no prepared account) · email · password · taken · busy · limit · fail
//
// WHAT IT CAN DO, exactly: make a new account whose e-mail is <username>@prep.lowispike.com (an address of ours with no mailbox;
// nothing is ever sent to it, the account is created confirmed); set a new made password on such an account; delete such an
// account; and, once, change such an account's e-mail and password to hers and end its sign-ins.
//
// WHY IT CANNOT BE TURNED INTO A WAY TO TAKE OVER SOMEONE'S ACCOUNT:
//   1. The only accounts it ever changes are those whose id is a row of public.creator_preps (row level security on, no policy,
//      no rights for anyone but the service role, so only this function writes it, and it writes a row only for an account it
//      made itself a moment before). An id, e-mail or username from the request is never handed to the admin API: the request
//      can only pick a ROW (by its id, by the hash of a link, or by the caller's own session), and the admin API gets that
//      row's user_id. A member's id is in no row.
//   2. Before every change the account is read again and must still carry our placeholder address for that row's username and
//      still be marked app_metadata.lowi_prep (only the service role can set that mark). An account with any other address is
//      left alone and its row is closed. So even a wrong row could not reach an account with a real e-mail.
//   3. After hand-over (handed_at) every action for that row is refused, for the owner too. A link works once: both ways of
//      making the account hers first take a short lock on the row, so two callers can never both win.
//   4. The link's token is 32 random bytes and only its SHA-256 is stored. Her e-mail is never stored by this function and no
//      password ever is, anywhere, in readable form. Nothing is logged: handler.ts has no console call.
//   5. Limits (public.fn_rate_take; no answer from the counter = the call is refused): 10 creates a day; 120 owner calls an hour;
//      peek 30 an hour per link, 60 per caller address, 600 for everyone; claim 10 an hour per link or account, 20 per caller
//      address, 300 for everyone. A caller address is only ever kept as part of a hash.
//   6. What a claim tells: that an e-mail already has an account ("taken"). Sign-up tells anyone the same, and here it needs a
//      valid link or a prepared account's session and is limited to 10 tries an hour.
// 30 Dec 2026: WHAT "fill" MAY DO TO A MEMBER'S PAGE, AND WHAT IT CANNOT. It adds links, networks and a contact address to the link page
//   of a member, with that person's consent (the owner's word, 30 Dec 2026). It never reads, makes or changes a sign-in (points 1 to 4
//   stay as they are: the admin API is not asked for a member). The database refuses a page on which anything the person had is gone or
//   different (page_fill_keeps), never makes a page public and never gives it a link name: that stays the person's own tap. The person
//   finds a note on "My page" that says who put the links there, with "Take them out again" next to it.
//   What it cannot stop: a phone that was signed in before the hand-over keeps reading and writing that account's rows until its
//   access token runs out (the project's JWT lifetime); it can never renew, because its sign-in is ended here.
//
// Needs no secret of its own: SUPABASE_URL, SUPABASE_ANON_KEY and SUPABASE_SERVICE_ROLE_KEY are there for every function.
// SQL first: supabase/tx/creator_prep_20261225.sql (the table and the session helper), supabase/tx/rate_media_20261209.sql (the counter).
// Deploy: supabase functions deploy creator-prep --no-verify-jwt   (it checks the caller itself; list it in supabase/tx-functions.txt)
import { handle } from "./handler.ts";
import type { Account, Filled, IO, Page, Row } from "./handler.ts";

const URL0 = (Deno.env.get("SUPABASE_URL") || "").replace(/\/$/, ""), SERVICE = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "", ANON = Deno.env.get("SUPABASE_ANON_KEY") || "";
const UID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const svc = (extra?: Record<string, string>) => ({ apikey: SERVICE, Authorization: "Bearer " + SERVICE, "Content-Type": "application/json", ...(extra || {}) });
const T = () => AbortSignal.timeout(10000);
const done = async (r: Response) => { try { await r.body?.cancel(); } catch (_e) { /* nothing to read */ } };
const TABLE = URL0 + "/rest/v1/creator_preps";
// every id is checked here once more before it becomes part of an address
const id = (v: string) => { if (!UID.test(v)) throw new Error("id"); return v.toLowerCase(); };
const q = (v: string) => encodeURIComponent(v);
// one conditional change of one row; answers the changed row, or null when the condition did not hold
async function change(filter: string, set: Record<string, unknown>): Promise<Row | null> {
  const r = await fetch(TABLE + "?" + filter, { method: "PATCH", signal: T(), headers: svc({ Prefer: "return=representation" }), body: JSON.stringify(set) });
  if (!r.ok) { await done(r); throw new Error("db"); }
  const rows = await r.json();
  return Array.isArray(rows) && rows.length === 1 ? (rows[0] as Row) : null;
}

const io: IO = {
  now: () => Date.now(),
  random: (n) => crypto.getRandomValues(new Uint8Array(n)),
  async user(req) {
    const auth = req.headers.get("authorization") || "";
    if (!/^Bearer\s+\S+/.test(auth) || !URL0 || !ANON) return null;
    try {
      const r = await fetch(URL0 + "/auth/v1/user", { signal: T(), headers: { apikey: ANON, Authorization: auth } }); if (!r.ok) { await done(r); return null; }
      const u = await r.json(); return typeof u?.id === "string" ? { id: u.id, anon: u.is_anonymous === true } : null;
    } catch (_e) { return null; }
  },
  // the database decides who the owner is, asked with the CALLER'S token (never the service role): public.is_app_owner()
  async isOwner(req) {
    const auth = req.headers.get("authorization") || "";
    if (!/^Bearer\s+\S+/.test(auth) || !URL0 || !ANON) return false;
    try {
      const r = await fetch(URL0 + "/rest/v1/rpc/is_app_owner", { method: "POST", signal: T(), headers: { apikey: ANON, Authorization: auth, "Content-Type": "application/json" }, body: "{}" });
      if (!r.ok) { await done(r); return false; }
      return (await r.json()) === true;
    } catch (_e) { return false; }
  },
  // closed: when the counter does not answer, the call is refused
  async rate(bucket, subject, max, global) {
    try {
      const r = await fetch(URL0 + "/rest/v1/rpc/fn_rate_take", { method: "POST", signal: T(), headers: svc(), body: JSON.stringify({ p_bucket: bucket, p_subject: subject, p_max: max, p_global: global }) });
      if (!r.ok) { await done(r); return false; }
      return (await r.json()) === true;
    } catch (_e) { return false; }
  },
  db: {
    async all() {
      const r = await fetch(TABLE + "?select=*&order=created_at.desc&limit=500", { signal: T(), headers: svc() });
      if (!r.ok) { await done(r); throw new Error("db"); }
      const rows = await r.json(); return Array.isArray(rows) ? (rows as Row[]) : [];
    },
    async find(by, value) {
      if (by !== "user_id" && by !== "claim_hash" && by !== "username") throw new Error("by");
      if (by === "user_id") id(value); else if (!/^[a-z0-9._-]{1,64}$/.test(value)) return null;
      const r = await fetch(TABLE + "?select=*&" + by + "=eq." + q(value) + "&limit=1", { signal: T(), headers: svc() });
      if (!r.ok) { await done(r); throw new Error("db"); }
      const rows = await r.json(); return Array.isArray(rows) && rows.length === 1 ? (rows[0] as Row) : null;
    },
    async insert(row) {
      const r = await fetch(TABLE, { method: "POST", signal: T(), headers: svc({ Prefer: "return=minimal" }), body: JSON.stringify({ user_id: id(row.user_id), created_by: id(row.created_by), label: row.label, username: row.username }) });
      await done(r); return r.ok;
    },
    setLink: (uid, hash) => change("user_id=eq." + id(uid) + "&handed_at=is.null", { claim_hash: hash, claim_lock: null }),
    lock(by, value, lock, stale) {
      if (by !== "user_id" && by !== "claim_hash") throw new Error("by");
      if (by === "user_id") id(value); else if (!/^[0-9a-f]{64}$/.test(value)) throw new Error("hash");
      return change(by + "=eq." + q(value) + "&handed_at=is.null&or=(claim_lock.is.null,claim_lock.lt.%22" + q(stale) + "%22)", { claim_lock: lock });
    },
    async unlock(uid, lock) { await change("user_id=eq." + id(uid) + "&handed_at=is.null&claim_lock=eq." + q(lock), { claim_lock: null }); },
    hand: (uid, at) => change("user_id=eq." + id(uid) + "&handed_at=is.null", { handed_at: at, claim_hash: null, claim_lock: null }),
  },
  admin: {
    // a new account, confirmed at once so that no mail is ever sent to the placeholder address; only the service role can write
    // app_metadata, which is how the app and this function know a prepared account
    async create(email, password, label) {
      const r = await fetch(URL0 + "/auth/v1/admin/users", { method: "POST", signal: T(), headers: svc(), body: JSON.stringify({ email, password, email_confirm: true, user_metadata: { name: label }, app_metadata: { lowi_prep: true, lowi_prep_label: label } }) });
      if (!r.ok) { let t = ""; try { t = await r.text(); } catch (_e) { t = ""; } return r.status === 422 && /email_exists|already (been )?registered|already exists/i.test(t) ? "taken" : null; }
      const u = await r.json(); return typeof u?.id === "string" && UID.test(u.id) ? { id: u.id } : null;
    },
    async get(uid) {
      const r = await fetch(URL0 + "/auth/v1/admin/users/" + id(uid), { signal: T(), headers: svc() });
      if (!r.ok) { await done(r); return null; }
      const u = await r.json();
      return typeof u?.id === "string" ? ({ id: u.id.toLowerCase(), email: String(u.email || ""), prep: !!u.app_metadata && u.app_metadata.lowi_prep === true } as Account) : null;
    },
    // a new password (the auth server ends the account's sign-ins on a password change); with handed: her e-mail, confirmed, and
    // the "prepared" mark off
    async update(uid, c) {
      const body: Record<string, unknown> = { password: c.password };
      if (c.email) { body.email = c.email; body.email_confirm = true; }
      if (c.handed) body.app_metadata = { lowi_prep: false, lowi_prep_label: null };
      const r = await fetch(URL0 + "/auth/v1/admin/users/" + id(uid), { method: "PUT", signal: T(), headers: svc(), body: JSON.stringify(body) });
      if (r.ok) { await done(r); return "ok"; }
      let t = ""; try { t = await r.text(); } catch (_e) { t = ""; }
      return r.status === 422 && /email_exists|already (been )?registered|already exists/i.test(t) ? "taken" : "fail";
    },
    // the account and every row of it in one go (public.lowi_delete_account, the same the owner's Members tool uses; it answers
    // the names of the account's photo files, which are then removed). Without that function: the plain admin delete.
    async remove(uid) {
      const u = id(uid);
      const r = await fetch(URL0 + "/rest/v1/rpc/lowi_delete_account", { method: "POST", signal: T(), headers: svc(), body: JSON.stringify({ uid: u }) });
      if (r.ok) {
        let media: string[] = [];
        try { const j = await r.json(); media = Array.isArray(j?.media) ? j.media.filter((p: unknown) => typeof p === "string" && (p as string).indexOf(u + "/") === 0) : []; } catch (_e) { media = []; }
        for (let i = 0; i < media.length; i += 100) {
          try { const d = await fetch(URL0 + "/storage/v1/object/media", { method: "DELETE", signal: T(), headers: svc(), body: JSON.stringify({ prefixes: media.slice(i, i + 100) }) }); await done(d); } catch (_e) { /* files left behind, the account is gone */ }
        }
        return true;
      }
      await done(r);
      if (r.status !== 404) return false;
      const d = await fetch(URL0 + "/auth/v1/admin/users/" + u, { method: "DELETE", signal: T(), headers: svc() });
      await done(d); return d.ok;
    },
  },
  // our own SQL helper: it ends sign-ins only for an id that is in creator_preps
  async endSessions(uid) {
    const r = await fetch(URL0 + "/rest/v1/rpc/creator_prep_end_sessions", { method: "POST", signal: T(), headers: svc(), body: JSON.stringify({ p_user: id(uid) }) });
    await done(r); return r.ok;
  },
  // what the page looks like today, for the list and for "Your page is ready": name, link name, public or not. Nothing else is read.
  async pages(ids) {
    const list = ids.filter((v) => UID.test(v)).map((v) => v.toLowerCase()).slice(0, 500), o: Record<string, Page> = {};
    if (!list.length) return o;
    const r = await fetch(URL0 + "/rest/v1/profiles?select=id,name,handle,page_public&id=in.(" + list.join(",") + ")", { signal: T(), headers: svc() });
    if (!r.ok) { await done(r); return o; }
    const rows = await r.json();
    if (Array.isArray(rows)) for (const p of rows) { if (p && typeof p.id === "string") o[p.id.toLowerCase()] = { name: String(p.name || "").slice(0, 60), handle: typeof p.handle === "string" ? p.handle : "", public: p.page_public === true }; }
    return o;
  },
  // our own SQL helper (supabase/tx/creator_prep_20261225.sql creator_prep_page): the profiles row of a LISTED account that is not
  // handed over and, when a kit is given, the kit: checked by page_kit_clean for that account, then stored. Any other id: "no".
  async page(uid, name, kit) {
    const r = await fetch(URL0 + "/rest/v1/rpc/creator_prep_page", { method: "POST", signal: T(), headers: svc(), body: JSON.stringify({ p_user: id(uid), p_name: name, p_kit: kit }) });
    if (!r.ok) { await done(r); return { ok: false, why: "fail" }; }
    const a = await r.json();
    return a && a.ok === true ? { ok: true, kit: a.kit && typeof a.kit === "object" ? a.kit : {} } : { ok: false, why: typeof a?.why === "string" ? a.why : "fail" };
  },
  // the bring-over, exactly as in page-import/index.ts: the other page (core.ts builds the address from a checked name and follows
  // no redirect), a picture host (only ever an address that passed core.ts picUrl), and the one write into the bucket "media":
  // <account id>/link-<20 hex>.<jpg|png|webp>, path and type checked here once more.
  fetch: (url, init) => fetch(url, init),
  pic: (url, init) => fetch(url, init),
  async put(path, bytes, type) {
    const m = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\/link-[0-9a-f]{20}\.(jpg|png|webp)$/i.exec(path);
    if (!m || !URL0 || !SERVICE || type !== ({ jpg: "image/jpeg", png: "image/png", webp: "image/webp" } as Record<string, string>)[m[1].toLowerCase()]) return false;
    try {
      const r = await fetch(URL0 + "/storage/v1/object/media/" + path, { method: "POST", signal: AbortSignal.timeout(10000), headers: { apikey: SERVICE, Authorization: "Bearer " + SERVICE, "Content-Type": type, "x-upsert": "true", "cache-control": "max-age=31536000" }, body: bytes as unknown as BodyInit });
      await done(r);
      return r.ok;
    } catch (_e) { return false; }
  },
  // 30 Dec 2026, links on the page of somebody who already has an account: our own SQL helpers (supabase/tx/page_fill_20261230.sql)
  fill: {
    async find(q) { const a = await rpc("page_fill_find", { p_q: q }); return Array.isArray(a) ? a : []; },
    async get(uid) { return filled(await rpc("page_fill_get", { p_user: id(uid) })); },
    async set(owner, uid, was, kit) { return filled(await rpc("page_fill_set", { p_by: id(owner), p_user: id(uid), p_was: was, p_kit: kit })); },
    async undo(uid) { return filled(await rpc("page_fill_undo", { p_user: id(uid) })); },
  },
};
async function rpc(fn: string, args: Record<string, unknown>): Promise<unknown> {
  const r = await fetch(URL0 + "/rest/v1/rpc/" + fn, { method: "POST", signal: T(), headers: svc(), body: JSON.stringify(args) });
  if (!r.ok) { await done(r); return null; }
  return await r.json();
}
const filled = (a: unknown): Filled => (a && typeof a === "object" && typeof (a as Filled).ok === "boolean" ? a as Filled : { ok: false, why: "fail" });

Deno.serve(async (req) => {
  try { return await handle(req, io); }
  catch (_e) { return new Response(JSON.stringify({ ok: false, why: "fail" }), { status: 500, headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": "https://therealetm.github.io" } }); }
});
