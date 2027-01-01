'use strict';
/* 1 Jan 2027 (night), the owner's report: most clips are made in other chats with the assistant, and the Studio counted only its own jobs.
   DECISIONS.md "Clips from other chats count too". */
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path'), { createHash } = require('node:crypto');
const R = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8'), C = require('../studio/connect-core.js'), { world, withWorld } = require('./studio-world.cjs'), NOW = Date.now(), iso = h => new Date(NOW - h * 36e5).toISOString();
const F = 'https://db.example/functions/v1/studio-mcp';
test('what is reported is read strictly: a time with its zone and real seconds, old ones fall out, alike ones are two', () => {
  const u = C.usageOf({ clips: [{ at: iso(1), seconds: 16 }, { at: iso(1), seconds: 16 }, { at: iso(2), seconds: 9.5, id: 'gen 1/x' }, { at: iso(200), seconds: 9 }], clip: [iso(3) + ',12'] }, NOW); assert.equal(u.clips.length, 4); assert.equal(new Set(u.clips.map(c => c.ref)).size, 4); assert.equal(u.clips[2].ref, 'gen1x'); assert.equal(u.clips[3].sec, 12);
  assert.deepEqual(C.usageOf({ clips: [{ at: iso(1), seconds: 16 }] }, NOW).clips, u.clips.slice(0, 1), 'the same report names the same clip');
  for (const bad of [{}, { clips: [{ at: '2027-01-01T10:00:00', seconds: 5 }] }, { clips: [{ at: iso(1) }] }, { clips: [{ at: iso(1), seconds: 900 }] }, { clips: [{ at: iso(-2), seconds: 5 }] }, { clip: ['x'] }, { days: [{ day: '2027-02-31', clips: 1, seconds: 1 }] }, { days: [{ day: '2027-01-01', clips: 2, seconds: 9999 }] }, { full: 'soon' }, { full: iso(-3) }]) assert.ok(C.usageOf(bad, NOW).error, JSON.stringify(bad));
  const d = C.usageOf({ days: [{ day: '2026-12-30', clips: 2, seconds: 20 }], tz: 'Europe/Berlin', full: '1' }, NOW); assert.deepEqual(d.days, [{ day: '2026-12-30', n: 2, sec: 20 }]); assert.equal(d.tz, 'Europe/Berlin'); assert.equal(Date.parse(d.full), NOW); assert.equal(C.usageOf({ full: true, tz: "x'; drop" }, NOW).tz, 'UTC');
});
test('the assistant hears about it where it looks anyway, and the numbers come back to it', () => {
  const w = C.workDoc([], {}, { usage: F + '/usage' }); assert.match(w.other_clips, /usage/); assert.match(w.other_clips, /never a job/); assert.equal(C.workDoc([], {}, {}).other_clips, undefined);
  assert.match(C.passDoc('https://db.example', 'a'.repeat(43), {}).other_clips, /\/usage/); assert.match(C.INSTRUCTIONS, /usage_report/); assert.ok(C.INSTRUCTIONS.length < 1700 /* 1 Jan 2027, night: one line more, how to write to the person. Before: 1600 */);
  assert.deepEqual(C.usageSays({ added: 1, n: 5, sec: 60, full: { at: iso(1), back: iso(-9) } }).last_7_days, { clips: 5, seconds: 60 }); assert.match(C.usageSays({ full: { back: iso(-9) } }).weekly_limit, /at the earliest/);
  assert.deepEqual(C.planOf({ more: true, used: [], clips: [{ at: iso(1), sec: 5, pro: true, out: true }, { at: iso(1), sec: 5, pro: true, out: false }] }, NOW).seven, { out: 1, n: 2, sec: 10 }); assert.match(R('studio/ai-shelf.js'), /sv\.out\) wk \+= /);
  for (const k of ['wkOut', 'usHow', 'usHowF', 'plFineP']) { assert.equal(new Set(C.TX[k]).size, 3); for (const l of ['en', 'de', 'es']) assert.doesNotMatch(C.t(k, l, { c: 1, n: 'X', a: 10 }), /[{}—!]/); }
});
test('the doors: behind a link, by address, with the one-thing key; nobody else gets in', async () => {
  const db = world(), key = 'k'.repeat(43); db.ukeys = { [createHash('sha256').update(key).digest('hex')]: '11111111-1111-4111-8111-111111111111' };
  await withWorld(db, async ({ app, get, said }) => {
    const job = (await app('session.lena.x', { action: 'job_create', kind: 'food_video', title: 'Tomato rice bowl', steps: ['Rice', 'Tomatoes'], bite: false, photo: false })).j.id, P = (await app('session.lena.x', { action: 'pass_open', job })).j.url;
    const J = (u, b, h) => get(u, { method: 'POST', headers: { 'content-type': 'application/json', ...h }, body: JSON.stringify(b) });
    let r = await get(P + '/usage?clip=' + encodeURIComponent(iso(1) + ',12') + '&clip=' + encodeURIComponent(iso(2) + ',8')); assert.equal(r.status, 200); assert.deepEqual(r.j.last_7_days, { clips: 2, seconds: 20 }); assert.equal(db.usage[0].p_uid, db.jobs[0].uid);
    r = await J(P + '/usage', { clips: [{ at: iso(1), seconds: 7 }], full: iso(.5) }); assert.equal(r.j.added, 1); assert.match(r.j.weekly_limit, /reached/); assert.equal((await J(P + '/usage', { clips: [{ at: 'x' }] })).status, 400); assert.equal(db.usage.length, 2);
    assert.equal((await J(F + '/usage', { full: true })).status, 401); assert.equal((await J(F + '/usage', { full: true }, { authorization: 'Bearer ' + 'z'.repeat(43) })).status, 401);
    r = await J(F + '/usage', { days: [{ day: new Date(NOW - 864e5).toISOString().slice(0, 10), clips: 3, seconds: 30 }] }, { authorization: 'Bearer ' + key }); assert.equal(r.status, 200); assert.equal(db.usage[2].p_uid, '11111111-1111-4111-8111-111111111111'); assert.equal((await get(F + '/work', { headers: { authorization: 'Bearer ' + key } })).status, 401, 'the key opens nothing else');
    assert.deepEqual(said, []);
  });
});
test('the database: closed to people, the key only as its hash, no total of anybody written down', () => {
  const q = R('supabase/tx/studio_usage_20270101.sql'); assert.match(q, /alter table public\.studio_usage_keys enable row level security/); assert.match(q, /references auth\.users\(id\) on delete cascade/); assert.match(q, /revoke all on function public\.' \|\| f \|\| ' from public, anon, authenticated/); assert.match(q, /count\(\*\) from public\.app_admins\) = 1/); assert.doesNotMatch(q, /\b43[02]?\b|"clips"|Europe/);
});
