/* 29 Dec 2026: OAuth assistant door. Pure core + wiring pins; no network. */
'use strict';
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const root = path.join(__dirname, '..');
const CC = require(path.join(root, 'studio/connect-core.js'));
const read = f => fs.readFileSync(path.join(root, f), 'utf8');
const BASE = 'https://vnfwmifmsfecascwaody.supabase.co';
const UID = '00000000-0000-4000-8000-000000000001', NOW = 1800000000;
const good = { iss: BASE + '/auth/v1', exp: NOW + 3600, aud: 'authenticated', sub: UID, client_id: 'client-1', role: 'authenticated' };

test('metadata names Supabase Auth and the bare server address', () => {
  const m = CC.resourceMetadata(BASE);
  assert.equal(m.resource, BASE + '/functions/v1/studio-mcp');
  assert.deepEqual(m.authorization_servers, [BASE + '/auth/v1']);
  assert.deepEqual(m.bearer_methods_supported, ['header']);
  assert.equal(CC.mcpUrl(BASE + '/'), m.resource);
});
test('challenge points at the metadata document', () => {
  assert.equal(CC.challenge(BASE), 'Bearer resource_metadata="' + BASE + '/functions/v1/studio-mcp/.well-known/oauth-protected-resource"');
  assert.deepEqual(CC.doorOf('/functions/v1/studio-mcp/.well-known/oauth-protected-resource'), { door: 'metadata', token: '' });
});
test('claims: a real OAuth user token passes', () => {
  assert.equal(CC.claimsOk(good, BASE, NOW), true);
  assert.equal(CC.claimsOk({ ...good, aud: [CC.mcpUrl(BASE)] }, BASE, NOW), true);
});
test('claims: app session, wrong issuer/audience, expired, service role refused', () => {
  const noClient = { ...good }; delete noClient.client_id;
  for (const c of [noClient, { ...good, iss: 'https://evil.example/auth/v1' }, { ...good, aud: 'anon' },
    { ...good, exp: NOW - 1 }, { ...good, role: 'service_role' }, { ...good, sub: 'nope' }, null, 'x'])
    assert.equal(CC.claimsOk(c, BASE, NOW), false, JSON.stringify(c));
});
test('words: OAuth approve primary, legacy fallback, three languages', () => {
  for (const k of ['oauthT', 'oauthNote', 'grantsT', 'grantsNone', 'revoke', 'revoked', 'legacyT', 'legacyNote'])
    assert.equal(CC.TX[k].length, 3, k);
  assert.match(CC.t('lead', 'en'), /approve/i); assert.match(CC.t('how3', 'en'), /Approve/);
  assert.match(CC.t('legacyNote', 'en'), /cannot connect with Approve/);
  assert.doesNotMatch(CC.t('how1', 'en') + CC.t('how2', 'en') + CC.t('how3', 'en'), /paste the link/i);
});
test('function wiring: JWKS, challenge, own-user store, no link gate, no logging', () => {
  const fn = read('supabase/functions/studio-mcp/index.ts');
  assert.match(fn, /auth\/v1\/\.well-known\/jwks\.json/);
  assert.match(fn, /alg !== "ES256" && alg !== "RS256"/);
  assert.match(fn, /CC\.claimsOk\(claims, URL0\)/);
  assert.match(fn, /"WWW-Authenticate": CC\.challenge\(URL0\)/);
  assert.match(fn, /storeOf\(me\.uid, owner\)/);
  assert.match(fn, /studio_oauth_use/);
  assert.doesNotMatch(fn, /no_link/);
  assert.doesNotMatch(fn, /console\.(log|error|warn)/);
});
test('consent page: sign-in, details, approve/deny, redirect guard, no logging', () => {
  const js = read('oauth/consent/consent.js'), html = read('oauth/consent/index.html');
  assert.match(js, /authorization_id/); assert.match(js, /getAuthorizationDetails/);
  assert.match(js, /approveAuthorization/); assert.match(js, /denyAuthorization/);
  assert.match(js, /storageKey: 'lowi\.auth'/); assert.match(js, /signInWithPassword/);
  assert.match(js, /javascript:/); assert.doesNotMatch(js, /console\./);
  assert.match(html, /Content-Security-Policy/); assert.match(html, /no-referrer/);
});
test('page: server address + grants/revoke, legacy demoted', () => {
  const ui = read('studio/connect.js');
  assert.match(ui, /oauthHTML\(\)/); assert.match(ui, /C\.mcpUrl\(S\.SBURL\)/);
  assert.match(ui, /listGrants/); assert.match(ui, /revokeGrant/); assert.match(ui, /legacyT/);
});
test('setup checklist names every dashboard switch', () => {
  const doc = read('docs/studio-oauth-setup.md');
  for (const s of ['OAuth Server', 'Dynamic Client Registration', '/oauth/consent', 'Site URL', 'ES256', '--no-verify-jwt', 'feature_disabled'])
    assert.ok(doc.includes(s), s);
});
