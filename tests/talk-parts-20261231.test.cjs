'use strict';
/* 31 Dec 2026 (DECISIONS.md "Every part of a talking video is checked by itself"). A finished talking video came back twice with only its first
   clip in sync: the job never said which words belong to which clip, took a ticked box as the proof, and never asked how a clip was made. Now
   the app cuts the words into parts, each comes with its own check, the server measures picture and sound, and the finished video is taken only
   when every part has passed and it is as long as all of them. Fixture people only. */
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path');
const R = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8'), CC = require('../studio/connect-core.js');
const { world, withWorld, sendStills, sendPart, sendParts, SEEN, mp4 } = require('./studio-world.cjs');
const enc = encodeURIComponent, WEB = 'https://cdn.lena-kocht.example', SQL = R('supabase/tx/studio_job_parts_20261231.sql');
const SAY = 'I used to skip breakfast every day. Then I got hungry at eleven. I ate whatever was there, and I wondered why I was tired. Now I cook once on Sunday. It takes 3.5 hours less than before! ', TEXT = (SAY + SAY + SAY).trim();
const TALK = { action: 'job_create', kind: 'talk_video', title: 'Breakfast', say: 'typed', text: TEXT, seconds: 40 };
const row = (o, rep) => ({ state: 'approved', payload: Object.assign({ workflow: 'talk-like-this', flow: 'preview_first', make: 'video', seconds: 40 }, o), reports: Object.assign({ preview: { words: TEXT, film: 40 } }, rep) });
const ALL = '&checked=speech,words,voice,person,no_magic_props,behaviour';

test('the words are cut into parts: all of them, in order, whole sentences, never too long for one clip', () => {
  const w = t => t.toLowerCase().split(/[^\p{L}\p{N}']+/u).filter(Boolean);
  for (const sec of [9, 20, 40, 66, 90]) {
    const l = CC.sayParts(row({}, { preview: { words: TEXT, film: sec } })); assert.deepEqual(w(l.map(x => x.say).join(' ')), w(TEXT), 'nothing lost, nothing twice, ' + sec);
    assert.ok(l.every(x => x.sec <= CC.PART.most + 1), sec + ': ' + l.map(x => x.sec)); assert.deepEqual(l.map(x => x.n), l.map((x, i) => i + 1));
  }
  assert.ok(CC.sayParts(row({})).every(x => /[.!?]$/.test(x.say))); assert.ok(!CC.sayParts(row({})).some(x => /\b3\.$/.test(x.say)), 'a number is no end of a sentence');
  assert.equal(CC.sayParts(row({}, { preview: { film: 40 } })).length, 4, 'words not kept: still so many parts');
  for (const p of [{ format: 'text', say: 'typed' }, { make: 'photo' }, { workflow: 'viral-words-over-food' }, { flow: '' }]) { const j = row(p); if (p.format && !CC.isMute(j.payload)) continue; assert.equal(CC.sayParts(j).length, 0, JSON.stringify(p)); assert.equal(CC.partsNow(j), null); }
  const one = 'word '.repeat(120).trim(); assert.ok(CC.sayParts(row({}, { preview: { words: one, film: 48 } })).every(x => x.sec <= CC.PART.most + 1), 'a text without one full stop');
});
test('a check needs moments from the whole part; one that does not fit, a sound made apart, or a re-timed picture fails', () => {
  const film = { whole: true, sound: true, sec: 12, seen: 12, heard: 12 }, a = { made: 'together', tool: 'x tool', body: 'yes', saw: 'They nod and lift a hand.', sync: '0.6:open:open,2:shut:shut,5:open:open,6.5:shut:shut,9:open:open,11:shut:shut' }, is = (o, f) => CC.partCheckOf(Object.assign({}, a, o), Object.assign({}, film, f));
  assert.equal(is({}).ok, true); assert.equal(is({}).sync.length, 6);
  assert.deepEqual(is({ sync: '0.6:open:open,1:shut:shut,1.5:open:open,2:shut:shut,3:open:open,3.5:shut:shut' }).missing, ['sync'], 'only the beginning looked at');
  assert.deepEqual(is({ sync: 'yes' }).missing, ['sync']); assert.deepEqual(is({ sync: a.sync.replace(/shut/g, 'open') }).missing, ['sync'], 'never a shut mouth'); assert.deepEqual(CC.partCheckOf({}, film).missing, ['made', 'tool', 'body', 'saw', 'sync']);
  assert.equal(is({ sync: a.sync.replace('9:open:open', '9:open:shut') }).why, 'lips'); assert.equal(is({ made: 'apart' }).why, 'apart'); assert.equal(is({ body: 'no' }).why, 'body');
  assert.equal(is({}, { sound: false }).why, 'sound'); assert.equal(is({}, { seen: 26, heard: 24.97 }).why, 'tracks');
});
test('at the function: part by part, a bad one is refused and counted, and nothing finished comes in before all have passed', async () => {
  const db = world(); db.web['/off.mp4'] = [mp4({ sec: 40 }), 'video/mp4'];
  await withWorld(db, async ({ app, get }) => {
    const id = (await app('session.lena.x', TALK)).j.id, P = (await app('session.lena.x', { action: 'pass_open', job: id })).j.url, off = f => get(P + '/done?job=' + id + '&kind=official' + ALL + '&video_url=' + enc(WEB + f)); await get(P); await sendStills(db, get, P, id, 1);
    let r = await get(P + '/done?job=' + id + '&kind=preview&checked=person,place,framing,behaviour,broll,no_magic_props,clothes,real&voice=Ember&words=' + enc(TEXT) + '&video_url=' + enc(WEB + '/off.mp4')); assert.equal(r.status, 200, JSON.stringify(r.j));
    assert.equal(r.j.still_missing, undefined); assert.equal(r.j.all_files_here, true); assert.deepEqual(r.j.not_told_yet, ['how many images you generated'], 'nothing that is here is called missing');
    await app('session.lena.x', { action: 'job_approve', id }); let d = (await get(P)).j, k = d.parts.list.length; assert.equal(k, 4); assert.equal(d.parts.list.map(x => x.say).join(' '), TEXT); assert.deepEqual(d.parts.missing, [1, 2, 3, 4]);
    const make = d.make.join('\n'); assert.match(make, /ONE generation that makes picture and speech together/); assert.match(make, /never the whole text/); assert.match(make, /a good first part proves nothing/); assert.match(make, /Never stretch, squeeze, trim or re-time/); assert.ok(JSON.stringify(d).length < 16000, String(JSON.stringify(d).length));
    r = await off('/off.mp4'); assert.equal(r.status, 422); assert.deepEqual([r.j.error, r.j.passed, r.j.parts], ['parts_not_checked', 0, 4]);
    r = await sendPart(db, get, P, id, 1, 10, ''); assert.equal(r.status, 422); assert.equal(r.j.error, 'part_not_checked'); assert.match(r.j.note, /no proof that the lips fit/); assert.equal(db.jobs[0].reports.checks, undefined);
    r = await sendPart(db, get, P, id, 1, 10); assert.equal(r.status, 200, JSON.stringify(r.j)); assert.deepEqual([r.j.clips_here, r.j.clips_needed, r.j.next_part.part], [1, 4, 2]); assert.equal(r.j.next_part.say, d.parts.list[1].say);
    for (let i = 1; i <= 3; i++) { r = await sendPart(db, get, P, id, 2, 10, SEEN(10).replace('shut:shut', 'shut:open')); assert.equal(r.status, 422); assert.deepEqual([r.j.error, r.j.tries], ['part_does_not_fit', i]); assert.match(r.j.note, i < 3 ? /Generate this part anew/ : /stage=stuck/); }
    d = (await get(P)).j; assert.match(d.parts.list[1].not_taken, /mouth does not do/); assert.equal(d.parts.list[0].passed, true); let me = (await app('session.lena.x', { action: 'jobs_pull' })).j.jobs[0], ps = me.parts; assert.deepEqual([ps.ok, ps.of, ps.bad, ps.passed], [1, 4, [2], [1]]); assert.equal(me.reports.checks, undefined); assert.equal(me.sec.parts, 4);
    r = await sendPart(db, get, P, id, 3, 10, undefined, { seen: 11 }); assert.equal(r.j.error, 'part_does_not_fit'); assert.match(r.j.note, /re-timed alone/);
    r = await sendPart(db, get, P, id, 9, 10); assert.equal(r.j.error, 'which_clip'); await sendParts(db, get, P, id, 40);
    d = (await get(P)).j; assert.match(d.parts.now, /Generate nothing/); assert.equal(db.jobs[0].progress.done, 4);
    db.web['/short.mp4'] = [mp4({ sec: 38.9 }), 'video/mp4']; r = await off('/short.mp4'); assert.equal(r.status, 422); assert.equal(r.j.error, 'official_not_the_parts');
    db.web['/tr.mp4'] = [mp4({ sec: 40, seen: 40, heard: 38.9 }), 'video/mp4']; r = await off('/tr.mp4'); assert.equal(r.j.error, 'official_tracks_differ'); assert.equal(db.jobs[0].state, 'approved');
    r = await off('/off.mp4'); assert.equal(r.status, 200, JSON.stringify(r.j)); assert.equal(db.jobs[0].state, 'official_ready'); assert.equal(db.jobs[0].reports.official.voice, 'Ember', 'the approved voice needs no second telling'); assert.ok(!(r.j.not_told_yet || []).some(x => /voice/.test(x)));
    /* the person sees that the lips do not fit: every part has to pass again */
    await new Promise(z => setTimeout(z, 5)); r = await app('session.lena.x', { action: 'job_redo', id, why: ['lips'] }); assert.equal(r.status, 200, JSON.stringify(r.j)); d = (await get(P)).j; assert.match(d.fix.what[0], /the parts themselves are wrong/); assert.match(d.fix.keep, /Never cut parts out/); assert.deepEqual(d.parts.missing, [1, 2, 3, 4]); assert.equal(d.video_seconds.at_most, 40);
    r = await off('/off.mp4'); assert.equal(r.j.error, 'parts_not_checked');
  });
});
test('the database: closed to people, tries begin anew after a send-back, a bar that counts only what passed', () => {
  assert.match(SQL, /revoke all on function public\.studio_job_check\(uuid,uuid,integer,jsonb,integer\) from public, anon, authenticated;/); assert.match(SQL, /reports->'redo'->>'at'/); assert.match(SQL, /e\.value->'ok' = 'true'::jsonb and \(e\.value->>'at'\)::timestamptz >= since/);
});
test('the pages: the reason to tap, the parts and the note before the yes, in three languages', () => {
  assert.ok(CC.REDO.why.includes('lips')); const h = R('studio/handoff.js'); assert.match(h, /k === 'lips' \? !w\.prev && !!j\.parts/); assert.match(h, /=== 'still-' \+ \(ps \? 1 : c\.n\)/); assert.match(R('studio/plan.js'), /t\('ptAsk', \{a: x\.parts\}\)/);
  for (const l of ['en', 'de', 'es']) for (const k of ['rd_lips', 'ptAsk', 'ptT', 'ptOk', 'ptBad', 'ptPlay', 'rdParts']) assert.doesNotMatch(CC.t(k, l, { n: 'N', a: 5, d: 2, i: 3 }), /[{}\u2014]/, k + l);
  assert.deepEqual(CC.redoFrom({ why: ['lips'] }), { why: ['lips'], note: '' });
});
