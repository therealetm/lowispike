// creator-prep: the request handler, with everything it touches handed in (io), so it runs the same in the tests and on the server.
// See index.ts for what the function is, who may call it and why it cannot be turned against a member's account.
// This file logs nothing: no console call, no e-mail, id, username, password or token ever leaves it except in the one answer
// that is meant to carry it.
//
// The bring-over inside "create" (25 Dec 2026, the owner: "I want to do the least things I have to do possible") uses the SAME files
// as the app and the page-import function, copied into this folder by scripts/sync-creator-prep-core.cjs and never edited here:
// core.ts (which address is read, how, what is taken from it), page-import.ts (pics(): a link's picture into the account's own
// folder), guide-core.ts with kit-core.ts (found(), absorb(), finish(): what a person gets who ticks everything in the guide).
import { LIM as IMP, norm, picUrl, run } from "./core.ts";
import { pics } from "./page-import.ts";
import G from "./guide-core.ts";

export type Row = { user_id: string; created_by: string; label: string; username: string; created_at: string; claim_hash: string | null; claim_lock: string | null; handed_at: string | null };
export type Caller = { id: string; anon: boolean };                                   // who the bearer token belongs to
export type Account = { id: string; email: string; prep: boolean };                   // prep: app_metadata.lowi_prep === true
export type Page = { name: string; handle: string; public: boolean };                 // what the profile says today
export type IO = {
  now: () => number;
  random: (n: number) => Uint8Array;                                                    // n random bytes
  user: (req: Request) => Promise<Caller | null>;                                       // the caller's own session, checked by the auth server
  isOwner: (req: Request) => Promise<boolean>;                                          // public.is_app_owner() asked WITH THE CALLER'S TOKEN
  rate: (bucket: string, subject: string, max: number, global: number) => Promise<boolean>;   // false = over the limit, or the counter did not answer
  db: {
    all: () => Promise<Row[]>;
    find: (by: "user_id" | "claim_hash" | "username", value: string) => Promise<Row | null>;
    insert: (row: { user_id: string; created_by: string; label: string; username: string }) => Promise<boolean>;
    setLink: (id: string, hash: string | null) => Promise<Row | null>;                // only while not handed over; clears the lock
    lock: (by: "user_id" | "claim_hash", value: string, lock: string, stale: string) => Promise<Row | null>;   // only while not handed over and not locked
    unlock: (id: string, lock: string) => Promise<void>;
    hand: (id: string, at: string) => Promise<Row | null>;                            // handed_at, and the link and the lock go
  };
  admin: {
    create: (email: string, password: string, label: string) => Promise<{ id: string } | "taken" | null>;
    get: (id: string) => Promise<Account | null>;
    update: (id: string, change: { password: string; email?: string; handed?: boolean }) => Promise<"ok" | "taken" | "fail">;
    remove: (id: string) => Promise<boolean>;
  };
  endSessions: (id: string) => Promise<boolean>;
  pages: (ids: string[]) => Promise<Record<string, Page>>;
  // public.creator_prep_page (service role, and only for a listed account that is not handed over): the account's profiles row
  // (name = the owner's name for the page, made once) and, when kit is not null, the kit: checked by page_kit_clean for THAT
  // account and stored in page_kits. Nothing is stored that the check refused. kit in the answer = what was stored.
  page: (id: string, name: string, kit: Record<string, unknown> | null) => Promise<{ ok: boolean; why?: string; kit?: Record<string, unknown> }>;
  // the bring-over, as in page-import: the outside world, a picture host (only ever an address that passed picUrl), our bucket "media"
  fetch: (url: string, init?: RequestInit) => Promise<Response>;
  pic: (url: string, init?: RequestInit) => Promise<Response>;
  put: (path: string, bytes: Uint8Array, type: string) => Promise<boolean>;
  // 30 Dec 2026, the page of somebody who ALREADY has an account (supabase/tx/page_fill_20261230.sql, service role only). The database
  // keeps the rule that nothing the person has on the page may go or change, and never switches a page public.
  fill: {
    find: (q: string) => Promise<Found[]>;                                                // members with a real sign-in, by name or link name
    get: (id: string) => Promise<Filled>;                                                 // the page as it is now
    set: (owner: string, id: string, was: Record<string, unknown>, kit: Record<string, unknown>) => Promise<Filled>;   // was = the page that was read
    undo: (id: string) => Promise<Filled>;                                                // only while the page is still what we stored
  };
};
export type Found = { id: string; name: string; handle: string; public: boolean; n: number; at: string | null };
export type Filled = { ok: boolean; why?: string; kit?: Record<string, unknown>; name?: string; handle?: string; public?: boolean; n?: number; undo?: boolean };

// One place for the address of ours that a prepared account carries until hand-over. It has no mailbox and we never send to it.
// creator-prep-core.js holds the same two rules for the app (a test compares them).
export const DOMAIN = "prep.lowispike.com";
export const USER_RE = /^[a-z0-9]+(?:[._-][a-z0-9]+)*$/;
export const APP = "https://lowispike.com/";
export const LIM = { open: 20, createDay: 10, ownerHour: 120, peekToken: 30, peekIp: 60, peekAll: 600, claimToken: 10, claimIp: 20, claimAll: 300, lockMs: 120000, label: 60, userMin: 3, userMax: 30, pwMin: 8, pwMax: 72, mail: 254, body: 2000, fillBody: 9000, from: 4000, fillHour: 60 };
// what the made password is drawn from: 31 signs nobody mixes up when typing (no i, l, o, 0, 1); 20 of them are 99 bits
export const PW_ABC = "abcdefghjkmnpqrstuvwxyz23456789";
export const STATUS: Record<string, number> = { method: 405, body: 400, no: 403, limit: 429, fail: 500 };

const UID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const TOKEN = /^[A-Za-z0-9_-]{43}$/;                    // 32 bytes, base64url, no padding
const MAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;           // the app's own sign-up rule (index.html doSignup)
const ORIGINS = [/^https:\/\/therealetm\.github\.io$/, /^https:\/\/(www\.)?lowispike\.com$/, /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/, /^capacitor:\/\/localhost$/];
function cors(req: Request): Record<string, string> {
  const o = req.headers.get("origin") || "";
  return { "Access-Control-Allow-Origin": ORIGINS.some((r) => r.test(o)) ? o : "https://therealetm.github.io", "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type", "Access-Control-Allow-Methods": "POST, OPTIONS", Vary: "Origin" };
}

const hex = (b: ArrayBuffer) => Array.from(new Uint8Array(b)).map((x) => x.toString(16).padStart(2, "0")).join("");
export async function sha256(s: string): Promise<string> { return hex(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s))); }
const b64url = (b: Uint8Array) => btoa(String.fromCharCode(...b)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
export const placeholder = (username: string) => username + "@" + DOMAIN;
export const usernameOk = (s: unknown): s is string => typeof s === "string" && s.length >= LIM.userMin && s.length <= LIM.userMax && USER_RE.test(s);
// her own address: the sign-up rule, not too long, and never one of our placeholder addresses
export function mailOk(s: unknown): s is string {
  if (typeof s !== "string" || s.length > LIM.mail || !MAIL.test(s)) return false;
  const host = s.slice(s.lastIndexOf("@") + 1).toLowerCase().replace(/\.+$/, "");
  return host !== DOMAIN && !host.endsWith("." + DOMAIN);
}
export const passOk = (s: unknown): s is string => typeof s === "string" && s.length >= LIM.pwMin && s.length <= LIM.pwMax;
// a made password: five groups of four from PW_ABC, every sign drawn evenly (a byte of 248 or more is thrown away)
export function makePassword(random: (n: number) => Uint8Array): string {
  let s = "";
  for (let guard = 0; s.length < 20 && guard < 400; guard++) { for (const x of random(32)) { if (x < 248 && s.length < 20) s += PW_ABC[x % 31]; } }
  if (s.length < 20) throw new Error("random");
  return s.replace(/(.{4})(?=.)/g, "$1-");
}
function label(v: unknown): string {
  if (typeof v !== "string") return "";
  // deno-lint-ignore no-control-regex
  const s = v.replace(/[\u0000-\u001f\u007f\u2028\u2029]/g, " ").replace(/\s+/g, " ").trim();
  return s.length >= 1 && s.length <= LIM.label ? s : "";
}
const iso = (ms: number) => new Date(ms).toISOString();

// The Linktree name the owner typed, or "": page-import's own strict rule (core.ts norm), and only that service.
export function treeOf(v: unknown): string {
  if (typeof v !== "string") return "";
  const t = norm(v, "linktree");
  return t && t.src === "linktree" ? v : "";
}
// what a stored kit shows: its buttons and its round network symbols
const count = (kit: Record<string, unknown> | undefined | null): number => {
  const k = kit || {}, soc = k.social;
  return (Array.isArray(k.links) ? k.links.length : 0) + (soc && typeof soc === "object" ? Object.keys(soc as Record<string, unknown>).length : 0);
};
// Bring a Linktree over into the account `id` (a prepared account made a moment ago). Never throws.
// -> links: what is on the page now; pictures: how many link pictures were copied; why: a word when nothing could be brought over
// (limit · notfound · empty · redirect · big · slow · fetch · kit = our own check refused what was found · notallowed).
export async function bring(io: IO, owner: string, id: string, name: string, tree: string, hour: string): Promise<{ links: number; pictures: number; why?: string }> {
  const none = (why: string) => ({ links: 0, pictures: 0, why });
  try {
    // the same counter as every bring-over: 10 an hour per member, 600 an hour for everyone together
    if (!(await io.rate("page-import:" + hour, owner, IMP.perHour, IMP.allPerHour))) return none("limit");
    let r: Record<string, unknown>;
    try { r = await run(tree, "linktree", io.fetch); } catch (_e) { r = { ok: false, why: "fetch" }; }
    if (r.ok !== true) return none(typeof r.why === "string" && /^[a-z]{2,12}$/.test(r.why) ? r.why : "fetch");
    // what the guide shows as its tick list, with everything ticked
    const f = G.found(r, {});
    let map: Record<string, string> = {}, pictures = 0;
    const ask: string[] = G.picAsk(f.items, {}, (v: string) => picUrl(v, "linktree"));
    // the pictures are a second call in the app and a second take of the counter here; without it the links come without pictures
    if (ask.length && (await io.rate("page-import:" + hour, owner, IMP.perHour, IMP.allPerHour))) {
      try { const m = G.picMap({ ok: true, pics: await pics(ask, id, io) }, ask, id); map = m.map; pictures = m.copied; } catch (_e) { map = {}; pictures = 0; }
    }
    let saved = await io.page(id, name, G.finish(G.absorb({}, f.items, {}, map)));
    // our own check refused it with the pictures: once more without them, so the links are not lost over a picture
    if (!saved.ok && pictures) { pictures = 0; saved = await io.page(id, name, G.finish(G.absorb({}, f.items, {}, {}))); }
    if (!saved.ok) return none(saved.why === "notallowed" || saved.why === "no" ? "notallowed" : "kit");
    const links = count(saved.kit);
    return links ? { links, pictures } : none("empty");
  } catch (_e) { return none("fetch"); }
}

// What the owner pasted for a member's page: one Linktree address, or links one per line with or without a name next to them
// ("My podcast https://...", "https://... - My podcast"), or both. -> { tree, imp } ; imp has the shape the page readers answer with.
// Only text is taken apart here: which address is allowed on a page is decided by the page's own rules (guide-core.ts look, page_kit_clean).
export function pastedFrom(v: unknown): { tree: string; imp: { links: { t: string; u: string }[]; email: string } } {
  const out = { tree: "", imp: { links: [] as { t: string; u: string }[], email: "" } };
  if (typeof v !== "string") return out;
  const whole = v.trim();
  if (whole.length > LIM.from) return out;
  for (const line of whole.split(/[\r\n]+/).slice(0, 60)) {
    const s = line.trim(); if (!s) continue;
    const mail = /(?:mailto:)?([a-z0-9._%+-]{1,64}@[a-z0-9](?:[a-z0-9.-]{0,251}[a-z0-9])?\.[a-z]{2,24})/i.exec(s);
    const found = s.match(/(?:https?:\/\/|www\.)[^\s<>"']+|\b[a-z0-9](?:[a-z0-9-]*[a-z0-9])?(?:\.[a-z0-9-]+)*\.[a-z]{2,24}\/[^\s<>"']*/gi) || [];
    if (!found.length) { if (mail) { if (!out.imp.email) out.imp.email = mail[1]; } else if (/^@[a-z0-9._-]{3,60}$/i.test(s) && whole === s && treeOf(s)) out.tree = s; continue; }   // a bare word is no address: it could be a stranger's page
    // a name belongs to the line's one link; with several links on a line none of them gets it
    let name = s; for (const f of found) name = name.replace(f, " ");
    name = found.length === 1 ? name.replace(/^[\s\-–—:|>•*·]+|[\s\-–—:|>•*·]+$/g, "").replace(/\s+/g, " ") : "";
    for (const f of found) {
      const u = f.replace(/[),.;]+$/, "");
      if (/^(?:https?:\/\/)?(?:www\.)?linktr\.ee\//i.test(u)) { if (!out.tree && treeOf(u)) out.tree = u; continue; }
      out.imp.links.push({ t: name, u });
    }
  }
  return out;
}

// Put links on a member's page: what was pasted and, with a Linktree address, what stands there, added to what the person already
// has (never instead of it). Pictures are copied into THAT person's folder like in their own "Bring my links over".
export async function fill(io: IO, owner: string, id: string, from: unknown, hour: string): Promise<Record<string, unknown>> {
  const p = pastedFrom(from);
  if (!p.tree && !p.imp.links.length && !p.imp.email) return { ok: false, why: "nolink" };
  let r: Record<string, unknown> = p.imp, trouble = "";
  if (p.tree) {
    let t: Record<string, unknown>;
    if (!(await io.rate("page-import:" + hour, owner + ":fill", LIM.fillHour, IMP.allPerHour))) t = { ok: false, why: "limit" };
    else { try { t = await run(p.tree, "linktree", io.fetch); } catch (_e) { t = { ok: false, why: "fetch" }; } }
    if (t.ok === true) r = { ...t, email: t.email || p.imp.email, links: (Array.isArray(t.links) ? t.links : []).concat(p.imp.links) };
    else { trouble = typeof t.why === "string" && /^[a-z]{2,12}$/.test(t.why) ? t.why : "fetch"; if (!p.imp.links.length && !p.imp.email) return { ok: false, why: "tree_" + trouble }; }
  }
  for (let round = 0; round < 2; round++) {
    const now = await io.fill.get(id); if (!now.ok) return { ok: false, why: now.why || "gone" };
    const was = now.kit || {}, f = G.found(r, was), items = f.items as { as: string; t: string }[];
    if (!items.length) return { ok: false, why: f.over ? "fullpage" : "same", ...(trouble ? { tree: trouble } : {}) };
    const ask: string[] = G.picAsk(items, {}, (v: string) => picUrl(v, "linktree"));
    let map: Record<string, string> = {}, pictures = 0;
    if (ask.length && (await io.rate("page-import:" + hour, owner + ":fill", LIM.fillHour, IMP.allPerHour))) {
      try { const m = G.picMap({ ok: true, pics: await pics(ask, id, io) }, ask, id); map = m.map; pictures = m.copied; } catch (_e) { map = {}; pictures = 0; }
    }
    let saved = await io.fill.set(owner, id, was, G.absorb(was, items, {}, map));
    if (!saved.ok && saved.why === "kit" && pictures) { pictures = 0; saved = await io.fill.set(owner, id, was, G.absorb(was, items, {}, {})); }
    if (!saved.ok && saved.why === "again" && !round) continue;   // the person changed the page in this very moment: read it again, once
    if (!saved.ok) return { ok: false, why: saved.why || "fail" };
    return { ok: true, added: items.map((x) => String(x.t || "").slice(0, 80)), n: saved.n || 0, pictures, over: f.over || 0, name: now.name || "", handle: now.handle || "", public: !!now.public, ...(trouble ? { tree: trouble } : {}) };
  }
  return { ok: false, why: "again" };
}

export async function handle(req: Request, io: IO): Promise<Response> {
  const h = cors(req);
  const out = (b: Record<string, unknown>) => new Response(JSON.stringify(b), { status: b.ok ? 200 : STATUS[String(b.why)] || 200, headers: { ...h, "Content-Type": "application/json", "Cache-Control": "no-store" } });
  const no = () => out({ ok: false, why: "no" });
  if (req.method === "OPTIONS") return new Response("ok", { headers: h });
  if (req.method !== "POST") return out({ ok: false, why: "method" });
  let body: Record<string, unknown> = {};
  try { const t = await req.text(); if (t.length > LIM.fillBody) return out({ ok: false, why: "body" }); body = JSON.parse(t); if (t.length > LIM.body && !(body && body.action === "fill")) return out({ ok: false, why: "body" }); } catch (_e) { return out({ ok: false, why: "body" }); }
  if (!body || typeof body !== "object" || Array.isArray(body) || typeof body.action !== "string") return out({ ok: false, why: "body" });
  const action = body.action, now = io.now(), day = iso(now).slice(0, 10), hour = iso(now).slice(0, 13);

  // the row of a prepared account that is NOT handed over, by an id from the request; anything else is null
  const openRow = async (id: unknown): Promise<Row | null> => {
    if (typeof id !== "string" || !UID.test(id)) return null;
    const r = await io.db.find("user_id", id.toLowerCase());
    return r && !r.handed_at && UID.test(r.user_id) ? r : null;
  };
  // Before the admin API is asked to change an account, the account is read again: it must still carry OUR placeholder address
  // and still be marked as prepared. An account whose address was changed some other way is hers: the row is closed and
  // nothing is done to it.
  const still = async (row: Row): Promise<boolean> => {
    const u = await io.admin.get(row.user_id);
    if (u && u.id === row.user_id && u.prep === true && typeof u.email === "string" && u.email.toLowerCase() === placeholder(row.username)) return true;
    if (u) { try { await io.db.hand(row.user_id, iso(now)); } catch (_e) { /* next time */ } }
    return false;
  };
  // make the account hers: her address (confirmed), her password, no longer marked as prepared; the row is closed; every
  // sign-in that existed before ends. by/value say which row: the open link's hash, or the signed-in account itself.
  const makeHers = async (by: "user_id" | "claim_hash", value: string, email: string, password: string): Promise<string> => {
    const lock = iso(now), row = await io.db.lock(by, value, lock, iso(now - LIM.lockMs));
    if (!row || !UID.test(row.user_id) || row.handed_at) return "busy";
    let done = false;
    try {
      if (!(await still(row))) return by === "claim_hash" ? "link" : "no";
      const r = await io.admin.update(row.user_id, { email, password, handed: true });
      if (r !== "ok") return r === "taken" ? "taken" : "fail";
      done = true;
      let closed: Row | null = null;
      try { closed = await io.db.hand(row.user_id, lock); } catch (_e) { closed = null; }
      if (!closed) { try { await io.db.hand(row.user_id, lock); } catch (_e) { /* still() closes it at the next owner action */ } }
      try { await io.endSessions(row.user_id); } catch (_e) { /* the password change ended them already */ }
      return "";
    } finally {
      if (!done) { try { await io.db.unlock(row.user_id, lock); } catch (_e) { /* the lock runs out by itself */ } }
    }
  };

  try {
    // ---------- anyone with the link ----------
    if (action === "peek" || action === "claim") {
      const bad = () => out(action === "peek" ? { ok: false } : { ok: false, why: "link" });
      const t = body.t;
      if (typeof t !== "string" || !TOKEN.test(t)) return bad();
      const hash = await sha256(t), who = (await sha256("prep-ip:" + hour + ":" + ((req.headers.get("x-forwarded-for") || "").split(",")[0].trim() || "none"))).slice(0, 32);
      const peek = action === "peek";
      if (!(await io.rate((peek ? "prep-peek-ip:" : "prep-claim-ip:") + hour, who, peek ? LIM.peekIp : LIM.claimIp, peek ? LIM.peekAll : LIM.claimAll))) return out({ ok: false, why: "limit" });
      if (!(await io.rate((peek ? "prep-peek:" : "prep-claim:") + hour, hash.slice(0, 32), peek ? LIM.peekToken : LIM.claimToken, peek ? LIM.peekAll : LIM.claimAll))) return out({ ok: false, why: "limit" });
      const row = await io.db.find("claim_hash", hash);
      if (!row || row.handed_at || row.claim_hash !== hash || !UID.test(row.user_id)) return bad();
      if (peek) {
        let p: Page | undefined;
        try { p = (await io.pages([row.user_id]))[row.user_id]; } catch (_e) { p = undefined; }
        return out({ ok: true, name: (p && p.name) || row.label || "", handle: (p && p.handle) || "", public: !!(p && p.public && p.handle) });
      }
      const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
      if (!mailOk(email)) return out({ ok: false, why: "email" });
      if (!passOk(body.password)) return out({ ok: false, why: "password" });
      const why = await makeHers("claim_hash", hash, email, body.password);
      return out(why ? { ok: false, why } : { ok: true });
    }

    // ---------- everything else needs a real sign-in ----------
    const me = await io.user(req);
    if (!me || me.anon || !UID.test(me.id)) return no();

    // ---------- the prepared account itself: "Make this account yours" ----------
    if (action === "claim_self") {
      const row = await io.db.find("user_id", me.id.toLowerCase());
      if (!row || row.handed_at || row.user_id !== me.id.toLowerCase()) return no();
      if (!(await io.rate("prep-claim:" + hour, me.id, LIM.claimToken, LIM.claimAll))) return out({ ok: false, why: "limit" });
      const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
      if (!mailOk(email)) return out({ ok: false, why: "email" });
      if (!passOk(body.password)) return out({ ok: false, why: "password" });
      const why = await makeHers("user_id", row.user_id, email, body.password);
      return out(why ? { ok: false, why } : { ok: true });
    }

    // ---------- the owner ----------
    if (["list", "create", "newpass", "handover", "cancel", "remove", "find", "page", "fill", "unfill"].indexOf(action) < 0) return no();
    if (!(await io.isOwner(req))) return no();

    if (action === "create") {
      const name = label(body.label), username = typeof body.username === "string" ? body.username.trim().toLowerCase() : "";
      if (!name) return out({ ok: false, why: "name" });
      if (!usernameOk(username)) return out({ ok: false, why: "username" });
      // her Linktree, optional. A name we would not read is said at once: nothing is made, nothing is counted.
      const given = body.linktree === undefined || body.linktree === null || body.linktree === "" ? "" : body.linktree, tree = given === "" ? "" : treeOf(given);
      if (given !== "" && !tree) return out({ ok: false, why: "link" });
      const rows = await io.db.all();
      if (rows.some((r) => r.username === username)) return out({ ok: false, why: "taken" });
      if (rows.filter((r) => !r.handed_at).length >= LIM.open) return out({ ok: false, why: "full" });
      if (!(await io.rate("prep-create:" + day, me.id, LIM.createDay, LIM.createDay))) return out({ ok: false, why: "limit" });
      const password = makePassword(io.random);
      const made = await io.admin.create(placeholder(username), password, name);
      if (made === "taken") return out({ ok: false, why: "taken" });
      if (!made || !UID.test(made.id)) return out({ ok: false, why: "fail" });
      let kept = false;
      try { kept = await io.db.insert({ user_id: made.id.toLowerCase(), created_by: me.id.toLowerCase(), label: name, username }); } catch (_e) { kept = false; }
      // not in the list = not ours to keep: the account that was made a moment ago goes again (its id came from the admin API itself)
      if (!kept) { try { await io.admin.remove(made.id); } catch (_e) { /* an account nobody can sign in to: the password is thrown away here */ } return out({ ok: false, why: "fail" }); }
      const id = made.id.toLowerCase(), answer: Record<string, unknown> = { ok: true, id, label: name, username, password, links: 0, pictures: 0 };
      // The profiles row. The app makes it at a person's first sign-in (index.html pushProfile); a page cannot be saved without
      // one (page_kit_set: "noprofile"), so it is made here, with the owner's name for the page. The account carries no test mark
      // (index.ts admin.create sends none), so the server sees a normal member (page_person_ok).
      let profile = false;
      try { profile = (await io.page(id, name, null)).ok === true; } catch (_e) { profile = false; }
      if (tree) {
        const b = profile ? await bring(io, me.id, id, name, tree, hour) : { links: 0, pictures: 0, why: "profile" };
        answer.links = b.links; answer.pictures = b.pictures; if (b.why) answer.why = b.why;
      }
      return out(answer);
    }

    if (!(await io.rate("prep-owner:" + hour, me.id, LIM.ownerHour, LIM.ownerHour * 2))) return out({ ok: false, why: "limit" });

    if (action === "list") {
      const rows = await io.db.all();
      let pages: Record<string, Page> = {};
      try { pages = rows.length ? await io.pages(rows.map((r) => r.user_id)) : {}; } catch (_e) { pages = {}; }
      return out({ ok: true, preps: rows.map((r) => { const p = pages[r.user_id]; return { id: r.user_id, label: r.label, username: r.username, created_at: r.created_at, handle: (p && p.handle) || "", public: !!(p && p.public && p.handle), state: r.handed_at ? "handed" : r.claim_hash ? "link" : "ready", handed_at: r.handed_at || null }; }) });
    }

    // ---------- 30 Dec 2026: the page of somebody who already has an account. Links only: no sign-in is read, made or changed here ----------
    if (action === "find") {
      const q = typeof body.q === "string" ? body.q.replace(/\s+/g, " ").trim().slice(0, 40) : "";
      return out({ ok: true, people: q.replace(/^@/, "").length < 2 ? [] : await io.fill.find(q) });
    }
    if (action === "page" || action === "fill" || action === "unfill") {
      if (typeof body.id !== "string" || !UID.test(body.id)) return out({ ok: false, why: "gone" });
      const id = body.id.toLowerCase();
      if (action === "fill") return out(await fill(io, me.id.toLowerCase(), id, body.from, hour));
      if (action === "unfill") { const u = await io.fill.undo(id); return out(u.ok ? { ok: true, n: u.n || 0 } : { ok: false, why: u.why || "fail" }); }
      const p = await io.fill.get(id);
      return out(p.ok ? { ok: true, id, name: p.name || "", handle: p.handle || "", public: !!p.public, n: p.n || 0, undo: !!p.undo } : { ok: false, why: p.why || "gone" });
    }

    // the four that change one prepared account: only a row that exists and is not handed over
    const row = await openRow(body.id);
    if (!row) return out({ ok: false, why: "state" });
    if (action === "cancel") { await io.db.setLink(row.user_id, null); return out({ ok: true }); }
    if (!(await still(row))) return out({ ok: false, why: "state" });

    if (action === "newpass") {
      const password = makePassword(io.random);
      if ((await io.admin.update(row.user_id, { password })) !== "ok") return out({ ok: false, why: "fail" });
      try { await io.endSessions(row.user_id); } catch (_e) { /* the password change ended them already */ }
      return out({ ok: true, username: row.username, password });
    }
    if (action === "handover") {
      const token = b64url(io.random(32));
      if (!TOKEN.test(token)) return out({ ok: false, why: "fail" });
      const set = await io.db.setLink(row.user_id, await sha256(token));
      if (!set) return out({ ok: false, why: "state" });
      return out({ ok: true, link: APP + "claim/#t=" + token });
    }
    // remove
    if (!(await io.admin.remove(row.user_id))) return out({ ok: false, why: "fail" });
    return out({ ok: true });
  } catch (_e) {
    return out({ ok: false, why: "fail" });
  }
}
