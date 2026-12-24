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
// browser User-Agent. It returns text and https links only, follows none of them, stores nothing and logs nothing of the page.
// Pictures of the other service are not taken over.
// Limits: 10 an hour per member, 600 an hour for everyone (public.fn_rate_take, supabase/tx/rate_media_20261209.sql; when the
// counter itself does not answer, the call goes on, as in the other functions).
// Needs no secret of its own: SUPABASE_URL, SUPABASE_ANON_KEY and SUPABASE_SERVICE_ROLE_KEY are there for every function.
// No SQL. Deploy: supabase functions deploy page-import --no-verify-jwt   (it checks the caller itself; list it in supabase/tx-functions.txt)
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
};

Deno.serve(async (req) => {
  try { return await handle(req, io); }
  catch (_e) { return new Response(JSON.stringify({ ok: false, why: "fail" }), { status: 500, headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": "https://therealetm.github.io" } }); }
});
