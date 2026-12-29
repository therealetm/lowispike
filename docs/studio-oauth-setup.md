# Connect your AI with OAuth — owner setup (29 Dec 2026)

The assistant connects by approval, not by a copied secret. The person adds one
server address in their assistant, signs in to LOWiSPIKE, taps **Approve**, and
the assistant gets its own short-lived token from Supabase Auth. The old
private-link way stays as a fallback for assistants without OAuth.

Server address (not a secret):
`https://vnfwmifmsfecascwaody.supabase.co/functions/v1/studio-mcp`

## Exact dashboard settings (Emmanuel / Fable)

Do these in order. Nothing here is live until all of it is done.

1. **Deploy the frontend** (this PR merged): the consent page must exist at
   `https://lowispike.com/oauth/consent` before OAuth is switched on.
2. **Run the SQL** `supabase/tx/studio_oauth_20261229.sql` once in the Supabase
   SQL editor (daily-stop counter for OAuth assistants; safe to run twice).
3. **Deploy the function** with JWT verification off — it verifies tokens
   itself, and unauthenticated discovery must reach it:
   `supabase functions deploy studio-mcp --no-verify-jwt`
   (or set `verify_jwt = false` for `studio-mcp` in the dashboard function settings).
4. **Enable the OAuth 2.1 server**: Supabase Dashboard → project
   `vnfwmifmsfecascwaody` → **Authentication → OAuth Server** → enable
   **OAuth 2.1 server**. (Today
   `/.well-known/oauth-authorization-server/auth/v1` answers `feature_disabled`.)
5. **Enable Dynamic Client Registration** on the same page, so Muse and other
   MCP clients can register themselves.
6. **Set the Authorization Path** to `/oauth/consent` on the same page.
7. **Set the Site URL**: Authentication → **URL Configuration** → Site URL =
   `https://lowispike.com` (consent URL = Site URL + Authorization Path).
   Keep existing Redirect URLs as they are.
8. **Check JWT signing keys**: Authentication → **JWT Signing Keys** — an
   asymmetric key (**ES256** or **RS256**) must be the active signing key.
   If the project still signs with legacy HS256, migrate carefully and test
   sign-in right after.

## Verify

- `GET https://vnfwmifmsfecascwaody.supabase.co/.well-known/oauth-authorization-server/auth/v1`
  no longer answers `feature_disabled`.
- `GET .../functions/v1/studio-mcp/.well-known/oauth-protected-resource`
  answers metadata naming `.../auth/v1` as authorization server.
- Unauthenticated MCP `POST` answers `401` + `WWW-Authenticate: Bearer resource_metadata="..."`.
- In Muse: custom connector with only the server address → sign in →
  **Approve** → `studio_overview` and `jobs_list` answer for your own Studio,
  including jobs already waiting.
- Studio → Connect your AI lists it under **Connected assistants**;
  **Switch off** revokes (refresh/session die at once; an already-issued
  access token can live until expiry, up to ~1 hour).

## Security notes

- Assistant still cannot post or spend credits.
- Every tool runs for the token's own user only; members and owner only.
- JWKS-verified (ES256/RS256 only), pinned issuer, expiry, audience, user id
  and `client_id` checked; ordinary app sessions have no `client_id`.
- Supabase does not yet bind `aud` to this resource (`aud` = `authenticated`);
  `client_id` + issuer + JWKS + own-user scoping compensate. A custom
  access-token hook could set a resource audience later, with its own test.
- Dynamic registration: client name is self-declared; consent page shows the
  exact return address and warns. Only approve connections you started.
- No token, authorization id or secret is logged.
