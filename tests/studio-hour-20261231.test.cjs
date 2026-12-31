'use strict';
/* 31 Dec 2026 (late), Emmanuel: "my hourly thingy got reset, but I'm not even getting a notification that it got a reset or seeing that it got a
   reset ... I want everything to be tracked, you know ... like a status bar." DECISIONS.md "What you used, and when it is free again". */
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path');
const R = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8'), C = require('../studio/connect-core.js'), { world, withWorld, KEYS, LENA } = require('./studio-world.cjs');
const now = Date.now(), ago = m => new Date(now - m * 60e3).toISOString(), clips = l => ({ clips: Object.fromEntries(l.map((m, i) => [i + 1, { name: 'clip-' + (i + 1) + '.mp4', sec: 5, at: ago(m) }])) });
test('what was used is counted from what arrived: the rolling hour over all videos, and the last 24 hours', () => {
  const jobs = [{ reports: clips([5, 20, 70]) }, { reports: { ...clips([30]), preview: { images: 9 } }, preview_at: ago(50) }, { official_at: ago(100), reports: {} }, { official_at: ago(3000), reports: clips([3000]) }], u = C.usedOf(jobs, null, now);
  assert.deepEqual(u.day, { prev: 1, done: 1, pics: 9, clips: 4 }); assert.equal(u.hour.n, 3); assert.equal(u.hour.max, 10); assert.equal(u.hour.wait, false); assert.equal(Math.round((u.hour.back * 1000 - now) / 60e3), 30, 'the oldest of the hour is free again first');
  assert.deepEqual(C.usedOf([], null, now).hour, { n: 0, max: 10, wait: false, back: 0, free: 0 });
});
test('a break: full until its end, then free again, and what was before it does not count any more', () => {
  const jobs = [{ reports: clips([40, 45, 3]) }], w = C.usedOf(jobs, { at: ago(20), back: new Date(now + 45 * 60e3).toISOString() }, now).hour; assert.equal(w.wait, true); assert.equal(w.n, 10); assert.ok(w.back * 1000 > now);
  const f = C.usedOf(jobs, { at: ago(35), back: ago(5) }, now).hour; assert.equal(f.wait, false); assert.equal(f.n, 1); assert.equal(Math.round((now - f.free * 1000) / 60e3), 5); assert.equal(C.usedOf(jobs, { at: ago(400), back: ago(300) }, now).hour.free, 0, 'old news is no news');
});
test('the message: only the database\'s clock may ask for it, it goes to the phone of the one it concerns, and it names nobody', async () => {
  const { webcrypto: W } = require('crypto'), b64 = b => Buffer.from(b).toString('base64url'), kp = await W.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']), dh = await W.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits']);
  KEYS.N1_VAPID_JWK = JSON.stringify(await W.subtle.exportKey('jwk', kp.privateKey)); KEYS.N1_VAPID_PUB = b64(await W.subtle.exportKey('raw', kp.publicKey));
  const db = world(), base = db.fetch; let due = [LENA], asked = 0, back = ago(3); db.phones = [{ endpoint: 'https://web.push.apple.com/abc', p256dh: b64(await W.subtle.exportKey('raw', dh.publicKey)), auth: b64(W.getRandomValues(new Uint8Array(16))), lang: 'de', tz: 'UTC', tzo: 0, qs: 0, qe: 0 }];
  const J = v => new Response(JSON.stringify(v), { status: 200, headers: { 'content-type': 'application/json' } });
  db.fetch = (i, o) => { const u = String(typeof i === 'string' ? i : i.url); if (u.includes('/rest/v1/tx_cfg')) return Promise.resolve(J([{ tick: 'the-key' }])); if (u.includes('rpc/studio_hour_due')) { asked++; const d = due; due = []; return Promise.resolve(J(d)); } if (u.includes('rpc/studio_hour_get')) return Promise.resolve(J({ at: ago(70), back })); return base(i, o); };
  try {
    await withWorld(db, async ({ raw, app }) => {
      const tick = k => raw(new Request('https://x.example/functions/v1/studio-mcp', { method: 'POST', headers: { 'content-type': 'application/json', 'x-tick': k }, body: '{"action":"hour_tick"}' }));
      assert.equal((await tick('wrong')).status, 403); assert.equal(asked, 0); assert.equal(db.pushed.length, 0);
      const r = await tick('the-key'); assert.equal(r.status, 200); assert.deepEqual(await r.json(), { ok: true, told: 1 }); assert.equal(db.pushed.length, 1); await tick('the-key'); assert.equal(db.pushed.length, 1, 'once');
      let n = (await app('session.lena.x', { action: 'jobs_news', lang: 'en' })).j.news.filter(x => x.id === 'hour'); assert.equal(n.length, 1); assert.equal(n[0].t, 'The break is over'); assert.match(n[0].b, /about 10 in an hour/); assert.match(n[0].phase, /^\d+$/);
      back = new Date(now + 9e5).toISOString(); n = (await app('session.lena.x', { action: 'jobs_news', lang: 'en' })).j.news.filter(x => x.id === 'hour'); assert.equal(n.length, 0, 'not before it is over');
      assert.ok((await app('session.lena.x', { action: 'jobs_pull' })).j.hour.back);
    });
  } finally { delete KEYS.N1_VAPID_JWK; delete KEYS.N1_VAPID_PUB; }
});
test('the table and its functions are closed to people, and the list hands the hour on to the page', () => {
  const q = R('supabase/tx/studio_hour_20261231.sql'); assert.match(q, /alter table public\.studio_ai_hour enable row level security/); assert.match(q, /revoke all on function public\.studio_hour_cap\(uuid,integer\), public\.studio_hour_get\(uuid\), public\.studio_hour_due\(\) from public, anon, authenticated/); assert.match(q, /on delete cascade/);
  assert.match(R('studio/connect.js'), /if \('hour' in j\) r\.hour = j\.hour/); assert.match(R('studio/plan.js'), /StudioShelf\.usedPage\(\)/);
  for (const k of ['usT', 'usH', 'usHn', 'usWait', 'usFree', 'usNext', 'usHow', 'ntHour', 'ntHourB']) assert.equal(new Set(C.TX[k]).size, 3, k);
});
