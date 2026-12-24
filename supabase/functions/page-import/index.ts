// page-import: "Bring my links over" for My page (24 Dec 2026, DECISIONS.md "My page is a guide, and links come over from Linktree").
// The owner, 24 Dec 2026, about a creator's Linktree with 11 buttons: she already has all of that somewhere, she must not type it again.
//
// Signed in (Authorization: Bearer <the app session>; a guest or an anonymous session is refused):
//   POST {url, src?}   url: what the person typed ("linktr.ee/name", "https://beacons.ai/name", "@name", "name");
//                      src: "linktree" | "beacons", only used for a bare name.
//   -> 200 {ok:true, src, name, bio, email?, links:[{t,u,sub?}], social:[{k,u}]}
//   -> {ok:false, why}  why: signin 401 · link 400 (not an address we read) · limit 429 · notfound / empty / redirect / big 422 ·
//                       slow 504 · fetch 502 · body 400 · method 405
//
// What it reads: ONLY https://linktr.ee/<name> or https://beacons.ai/<name>. The address is built here from a strictly checked name
// (core.ts norm), never taken from the caller. Redirects are not followed (redirect: "manual"); one to the same service's person
// page is read again by the same rule, anything else is refused. 8 seconds for the answer and its body, 1.5 MB, no cookies, a plain
// browser User-Agent. It returns text and https links only, follows none of them, and logs nothing of the page. This first action
// stores nothing. Since 25 Dec 2026 its answer also says where a link's picture and the person's own photo are (links[].pic, avatar:
// https addresses on the other service's own picture host only, core.ts PIC_HOSTS) and picsSkipped, a bare count of pictures on a
// host that list misses. The pictures themselves are only ever read by the second action:
//
// THE SECOND ACTION, 25 Dec 2026 (DECISIONS.md "a link's picture comes over and lives in our storage"). Same sign-in rule.
//   POST {pics: [address, ...]}   1 to 24 addresses, as the first action returned them (links[].pic, avatar).
//   -> 200 {ok:true, pics:[{from, to} | {from, why}]}   one answer per address, in the order sent. to = our own public address:
//                       https://<project>.supabase.co/storage/v1/object/public/media/<caller's member id>/link-<20 hex>.<jpg|png|webp>
//                       why: link (not a picture address we read: never requested) · redirect · notfound · big · type · fetch · slow · store
//   -> {ok:false, why}  why: signin 401 · body 400 · many 400 (more than 24) · limit 429 · method 405
// Why a copy: a page must never show a picture from another company's server. A visitor's phone would then contact that company
// just by looking at a page. So the picture is copied once, here, and the page draws only the copy.
// What it reads: each address is checked again on the server by core.ts picUrl (the client is never trusted): https, the host
//   exactly one of PIC_HOSTS (today ugc.production.linktr.ee; NOT yet confirmed against a live page), no name or password, no port,
//   no IP address. Anything else is answered with why "link" and nobody is asked. GET with redirect: "manual" and NO redirect is
//   followed, 5 seconds over answer and body, 1.5 MB, no cookies, the same plain User-Agent; at most 4 at a time and 20 seconds for
//   the whole call (what did not finish: why "slow").
// What it stores: only bytes that ARE a JPEG, PNG or WebP by their first bytes (core.ts picKind; never SVG, HTML or anything else,
//   and never by a header or a file name), unchanged, in the public bucket "media" under <caller's member id>/link-<first 20 hex of
//   the SHA-256 of the bytes>.<jpg|png|webp>, with the content type that belongs to those bytes, upsert (the same picture again is
//   the same file), cache one year. Nothing else is written: no table row, no log line about a picture, an address or a page.
// Why this is neither a general fetcher nor an upload of arbitrary files:
//   - it requests only listed hosts and follows no redirect, so it cannot be pointed at another site or at anything internal;
//   - the answer never contains what was fetched, only our own address or a short why;
//   - the bytes come from that host, not from the caller, and must be one of three picture formats by their magic bytes, at most 1.5 MB;
//   - the caller chooses neither folder (their own member id, from the checked session) nor name (the hash of the bytes) nor type;
//   - it counts against the member's 10 an hour like a bring-over (one call = one take), so at most 240 pictures an hour per member.
// What page_kit_clean then accepts as a link's picture (key p) is exactly this folder and name shape (supabase/tx/page_kit_pics_20261225.sql).
// Limits: 10 an hour per member, 600 an hour for everyone, both actions together (public.fn_rate_take,
// supabase/tx/rate_media_20261209.sql; when the counter itself does not answer, the call goes on, as in the other functions).
// Needs no secret of its own: SUPABASE_URL, SUPABASE_ANON_KEY and SUPABASE_SERVICE_ROLE_KEY are there for every function.
// SQL: none for the function itself. Deploy: supabase functions deploy page-import --no-verify-jwt   (it checks the caller itself; list it in supabase/tx-functions.txt)
// core.ts is page-import-core.js between its @core marks (scripts/sync-page-import-core.cjs; a test compares them).
import { handle } from "./handler.ts";
import type { IO } from "./handler.ts";

const URL0 = (Deno.env.get("SUPABASE_URL") || "").replace(/\/$/, ""), SERVICE = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "", ANON = Deno.env.get("SUPABASE_ANON_KEY") || "";

const io: IO = {
  async user(req) {
    const auth = req.headers.get("authorization") || "";
    if (!/^Bearer\s+\S+/.test(auth) || !URL0 || !ANON) return null;
    try {
      const r = await fetch(URL0 + "/auth/v1/user", { headers: { apikey: ANON, Authorization: auth } }); if (!r.ok) return null;
      const u = await r.json(); return typeof u?.id === "string" ? { id: u.id, anon: u.is_anonymous === true } : null;
    } catch (_e) { return null; }
  },
  async rate(bucket, subject, max, global) {
    try {
      const r = await fetch(URL0 + "/rest/v1/rpc/fn_rate_take", { method: "POST", headers: { apikey: SERVICE, Authorization: "Bearer " + SERVICE, "Content-Type": "application/json" }, body: JSON.stringify({ p_bucket: bucket, p_subject: subject, p_max: max, p_global: global }) });
      return r.ok ? (await r.json()) !== false : true;
    } catch (_e) { return true; }
  },
  fetch: (url, init) => fetch(url, init),
  now: () => Date.now(),
  // a picture: called only by core.ts fetchPic, with an address that passed picUrl and with redirect: "manual"
  pic: (url, init) => fetch(url, init),
  // the one write: a checked picture into the caller's own folder of the public bucket "media" (service role; the path and the type
  // are checked here once more, so nothing but <member id>/link-<20 hex>.<jpg|png|webp> can ever be written by this function)
  async put(path, bytes, type) {
    const m = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\/link-[0-9a-f]{20}\.(jpg|png|webp)$/i.exec(path);
    if (!m || !URL0 || !SERVICE || type !== ({ jpg: "image/jpeg", png: "image/png", webp: "image/webp" } as Record<string, string>)[m[1].toLowerCase()]) return false;
    try {
      const r = await fetch(URL0 + "/storage/v1/object/media/" + path, { method: "POST", signal: AbortSignal.timeout(10000), headers: { apikey: SERVICE, Authorization: "Bearer " + SERVICE, "Content-Type": type, "x-upsert": "true", "cache-control": "max-age=31536000" }, body: bytes as unknown as BodyInit });
      try { await r.body?.cancel(); } catch (_e) { /* nothing to read */ }
      return r.ok;
    } catch (_e) { return false; }
  },
};

Deno.serve(async (req) => {
  try { return await handle(req, io); }
  catch (_e) { return new Response(JSON.stringify({ ok: false, why: "fail" }), { status: 500, headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": "https://therealetm.github.io" } }); }
});
