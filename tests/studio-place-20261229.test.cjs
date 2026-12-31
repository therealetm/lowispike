'use strict';
/* 29 Dec 2026, night (DECISIONS.md "Your place, your voice, and speech made in the video"): the owner's second and third report after real tests
   with an assistant: a kitchen nobody knew, a finished video that was the preview's sound with lips moved to it, a voice nobody had
   chosen, and nothing about how the person in the reference behaves.
   Checked here: the rules an assistant gets (studio/connect-core.js), the REAL function file against tests/studio-world.cjs, the SQL's own
   guards, the note about behaviour (studio/remix-core.js), the page's rules (studio/me.js). Not checked here: what a real assistant's
   pictures, voices and videos look like. Fixture people only. */
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), R = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const CC = require('../studio/connect-core.js'), RX = require('../studio/remix-core.js'), { world, withWorld, sendStills, CHECKED, WORDS, LENA, BASE, mp4, sendParts, SYNC } = require('./studio-world.cjs');
const ME = R('studio/me.js'), HO = R('studio/handoff.js'), FN = R('supabase/functions/studio-mcp/index.ts'), SQL = R('supabase/tx/studio_me_place_20261229.sql'), WEB = 'https://cdn.lena-kocht.example', enc = encodeURIComponent, all = j => j.rules.join('\n');
const KIT = { id: 'p-0a1b2c3d', kind: 'kitchen', style: '', photos: ['place-0a1b2c3d.jpg', 'place-1a2b3c4d.jpg'] }, CAR = { id: 'p-1a2b3c4d', kind: 'car', style: 'night', photos: [] }, GYM = { id: 'p-2a2b3c4d', kind: 'gym', style: '', photos: ['place-2a2b3c4d.jpg'] };
const WHO = { photos: ['photo-0a1b2c3d.jpg'], voice: { who: 'woman', type: '' }, places: [KIT, CAR], place: KIT.id }, LINK = 'https://www.tiktok.com/@tom/video/7000000000000000001';
const food = (o, me) => CC.foodJobOf(Object.assign({ title: 'Eggs and potatoes', steps: ['Eggs', 'Potatoes', 'Tuna'], photo: true }, o), { lang: 'en', me }), talk = (o, me) => CC.jobItem({ id: 'x', state: 'working', kind: 'talk_video', payload: CC.leanOf(CC.talkJobOf(Object.assign({ say: 'own', lang: 'en' }, o))), me }).payload, LIKE = { id: 'V1', link: LINK, said: 'word '.repeat(40), creator: 'Tom' };
const FOOD = { action: 'job_create', kind: 'food_video', title: 'Eggs and potatoes', steps: ['Eggs', 'Potatoes', 'Tuna'], photo: true }, TALK = { action: 'job_create', kind: 'talk_video', title: 'Me', say: 'own', lang: 'de', like: LIKE };

/* ---------------- 1. the place ---------------- */
test('the place: three photos of a kitchen, and every picture is asked to be in that kitchen; the invented one is out of the prompt', () => {
  const j = food({ place: KIT.id }, WHO); assert.deepEqual(j.inputs, ['food.jpg', 'person-1.jpg', 'location-1.jpg', 'location-2.jpg']); assert.deepEqual(j.location.photos, ['location-1.jpg', 'location-2.jpg']); assert.equal(j.location.set, true);
  for (const re of [/THE LOCATION: every picture is in the kitchen in the location photos \(location-1\.jpg, location-2\.jpg\)/, /The same cabinets, worktop, board, hob and light in every shot/, /ignore any food, text, captions or people in them/, /as references with every single picture/, /A picture in a different, invented kitchen is thrown away and made again, never sent/]) assert.match(all(j), re);
  assert.doesNotMatch(j.look, /ordinary home kitchen/); assert.match(j.look, /The same kitchen as in location-1\.jpg, location-2\.jpg, in every picture/); const q = j.check.find(c => c.key === 'location'); assert.match(q.ask, /own kitchen from the location photos/);
  assert.ok(CC.gateOf(j, WHO, Array.from({ length: 12 }, (_, i) => 'still-' + (i + 1) + '.png'), 'person,hands,food,order,real').missing.some(c => c.key === 'location'), 'not taken without that answer');
  assert.deepEqual(CC.placeFiles(WHO, { place: KIT.id }), [{ as: 'location-1.jpg', name: KIT.photos[0] }, { as: 'location-2.jpg', name: KIT.photos[1] }]); assert.ok(food({ place: KIT.id, me: false }, WHO).inputs.includes('location-1.jpg'), 'also when only the food is in it');
});
test('no place: said out loud, never silent; a described one is used in its own words and asks for no photo check', () => {
  const none = food({ place: '' }, {}); assert.equal(none.location.set, false); assert.match(all(none), /NO LOCATION IS SET/); assert.match(all(none), /say when you send the preview back that it is made up/); assert.match(none.look, /ordinary home kitchen/); assert.ok(!none.check.some(c => c.key === 'location'));
  const me = { places: [{ id: KIT.id, kind: 'kitchen', style: 'wood', photos: [] }], place: KIT.id }, d = food({ place: KIT.id }, me); assert.match(all(d), /THE LOCATION was described by the person: a country kitchen/); assert.match(d.look, /a country kitchen/); assert.ok(!d.check.some(c => c.key === 'location'));
  assert.match(all(food({ place: 'p-ffffffff' }, WHO)), /NO LOCATION IS SET/, 'a place that was deleted is not quietly replaced by another one'); assert.match(all(food({}, WHO)), /NO LOCATION IS SET/, 'a job from before keeps what it had');
});
test('which place: cooking never happens in a car or a gym; a talking video like another one looks for the same kind of place', () => {
  assert.equal(CC.placeFor(WHO, 'food_video'), KIT.id); assert.equal(CC.placeFor({ places: [CAR, KIT], place: CAR.id }, 'food_video'), KIT.id); assert.equal(CC.placeFor({ places: [CAR, GYM], place: GYM.id }, 'food_video'), ''); assert.equal(CC.placeFor({ places: [CAR, KIT], place: CAR.id }, 'talk_video'), CAR.id); assert.equal(CC.placeFor({}, 'talk_video'), ''); assert.equal(CC.placeFor({}, 'talk_video', true), 'like');
  const t = talk({ like: LIKE, place: 'like' }, WHO); assert.match(all(t), /the reference decides which KIND of place it is/); assert.match(all(t), /their kitchen \(location-1\.jpg, location-2\.jpg\); their car \(the driver’s seat of a parked car at night/); assert.match(all(t), /Is one of them of the same kind as in the reference\? Then the video is made in that one/); assert.ok(t.inputs.includes('location-2.jpg')); assert.ok(t.check.some(c => c.key === 'location'));
  assert.match(all(talk({ like: LIKE, place: 'like' }, {})), /The person has saved no place of their own, so it is made up: say so/); const own = talk({ text: 'My granola lasts all week.', say: 'typed', place: CAR.id }, WHO); assert.match(all(own), /described by the person: the driver’s seat/);
  assert.match(all(talk({ like: LIKE, place: 'like', wear: 'in a garden' }, WHO)), /If payload\.wear names another place, that one wins/);
});
test('only places this app made: names, kinds and numbers are checked, and reading them twice changes nothing', () => {
  const l = CC.placesOf([KIT, KIT, { id: 'x', kind: 'kitchen', photos: KIT.photos }, { id: 'p-00000000', kind: 'castle', photos: KIT.photos }, { id: 'p-00000001', kind: 'car', photos: ['../../x.jpg'] }, { id: 'p-00000002', kind: 'gym', style: 'constructor', photos: [] }, { id: 'p-00000003', kind: 'car', style: 'day', photos: [] }]); assert.deepEqual(l.map(x => x.id), [KIT.id, 'p-00000003']);
  assert.equal(CC.placesOf(Array.from({ length: 9 }, (_, i) => ({ id: 'p-0000000' + i, kind: 'car', style: 'day' }))).length, CC.PERS.places); const m = CC.meOf(Object.assign({ offer: { list: [{ name: 'Ember', id: 'v1', about: 'calm', path: 'a/b.mp3' }] } }, WHO)); assert.deepEqual(CC.meOf(m), m);
  for (const k of Object.keys(CC.PLACES)) { assert.ok(CC.PLACES[k].en && CC.PLACES[k].keep, k); assert.match(ME, new RegExp('k_' + k + ': \\[')); for (const st of Object.keys(CC.PLACES[k].styles)) assert.match(ME, new RegExp('s_' + st + ': \\['), st); }
});

/* ---------------- 2. speech made in the video ---------------- */
test('the finished talking video: speech made inside it, never the preview\'s sound; a food video is still told over its pictures', () => {
  const t = talk({ like: LIKE, place: 'like' }, WHO), r = all(t);
  for (const re of [/THE SPEECH IS MADE INSIDE THE VIDEO: your video generation lets the person speak, mouth and voice in one go/, /never lay it \(or any other recording\) over the video, never lip-sync to it/, /word for word: the words spoken in that clip, payload\.voice\.describe, and how the person behaves/, /describe the voice with the same sentence every time/, /cannot speak\? Then tell your person so and stop/, /never the sound of an earlier video/ /* 30 Dec 2026, before: "never the same sound file" */]) assert.match(r, re);
  assert.match(t.voice.describe, /^a woman’s voice, English like somebody who grew up with it/); assert.deepEqual(t.check_official.map(c => c.key), ['speech', 'words', 'voice', 'person', 'no_magic_props', 'behaviour']); assert.match(CC.nowOf({ state: 'approved', payload: t }), /no lip-sync and no sound laid over it/);
  const f = food({ place: '' }, WHO); assert.match(all(f), /The voice is told over the pictures: nobody in them speaks/); assert.doesNotMatch(all(f), /MADE INSIDE THE VIDEO/); /* 30 Dec 2026 (DECISIONS.md "The finished video is the approved one, moving"): a finished food video came back with another kitchen, and nothing had asked. Before: no questions, always taken. */ assert.deepEqual(CC.officialChecksOf(f).map(c => c.key), ['pictures', 'words', 'voice', 'whole']); assert.equal(CC.gateOf(f, WHO, [], '', 'official').missing.length, 4); assert.equal(CC.gateOf(f, WHO, [], 'pictures,words,voice,whole', 'official'), null);
  assert.deepEqual(CC.officialChecksOf(talk({ say: 'typed', text: 'My granola lasts all week.' }, WHO)).map(c => c.key), ['speech', 'words', 'voice', 'person'], 'nobody to behave like');
});

/* ---------------- 3. how the person there behaves ---------------- */
test('the reference is watched first, for how the person there behaves; what the app noted goes along; the kind, never the person', () => {
  const seen = { sec: 20, energy: 'calm', cuts: [8], timed: [], frame: '', moves: [{ t: 1, what: 'looks straight into the camera' }, { t: 9, what: 'raises one hand' }] }, j = RX.talkJob({ say: 'same', card: { id: 'V1', link: LINK, creator: 'Tom' }, words: { transcript: 'word '.repeat(50) }, seen });
  assert.match(j.like.behaviour, /^energy calm; pace medium; 1 cut in 20 seconds; second 1: looks straight into the camera; second 9: raises one hand\.$/); assert.ok(RX.talkJob({ card: { id: 'V1', link: LINK }, seen: Object.assign({}, seen, { moves: Array.from({ length: 60 }, (_, i) => ({ t: i / 3, what: 'nods slowly and looks to the side for a while' })) }) }).like.behaviour.length <= 900);
  const t = talk(Object.assign({}, j, { place: 'like' }), WHO), r = all(t); assert.match(r, /WATCH THE REFERENCE FIRST \(like\.link\), from start to end and with sound, before you make any picture/); assert.match(r, /Take 2 or 3 pictures out of it for yourself/); assert.match(r, /mannerisms, gestures, face, energy, pace, pauses/); assert.match(r, /Noted when it was watched: energy calm/); assert.match(r, /Never take the reference person’s face, body, voice or name/);
  assert.ok(t.source_card.fields.some(x => /^behaviour:/.test(x))); assert.ok(t.check.some(c => c.key === 'behaviour')); assert.match(CC.nowOf({ state: 'working', payload: t }), /First watch the reference/);
});

/* ---------------- the real function file ---------------- */
test('the function: places go up once and into every new video; a video that is being made keeps its own; one that waits without a place gets it', async () => {
  const db = world(); await withWorld(db, async ({ app, get, said }) => {
    const waits = (await app('session.lena.x', FOOD)).j.id, busy = (await app('session.lena.x', FOOD)).j.id, open = async id => (await app('session.lena.x', { action: 'pass_open', job: id })).j.url, part = async (P, id, n) => (await get(P + '/part?job=' + id + '&name=' + n)).j[n], P1 = await open(busy); await get(P1); assert.deepEqual(db.jobs.map(j => j.payload.place), ['', ''], 'known to be without a place');
    let jobs = (await app('session.lena.x', { action: 'jobs_pull' })).j.jobs; assert.equal(jobs.find(j => j.id === waits).payload.place, '', 'the app can say so before it is sent');
    const names = []; for (let i = 0; i < 2; i++) { const r = await app('session.lena.x', { action: 'me_add', what: 'place' }); assert.match(r.j.name, /^place-[0-9a-f]{8}\.jpg$/); names.push(r.j.name); }
    let r = await app('session.lena.x', { action: 'me_set', places: [{ id: KIT.id, kind: 'kitchen', photos: names }], place: KIT.id }); assert.deepEqual(r.j.me.places, [], 'photos that never arrived do not count'); for (const n of names) db.files[LENA + '/me/' + n] = { bytes: 9 };
    r = await app('session.lena.x', { action: 'me_set', places: [{ id: KIT.id, kind: 'kitchen', photos: names }, CAR], place: KIT.id }); assert.equal(r.j.me.places.length, 2); assert.ok(r.j.me.places[0].photos[0].url); assert.equal(r.j.me.place, KIT.id);
    assert.equal(db.jobs.find(j => j.id === waits).payload.place, KIT.id); assert.equal(db.jobs.find(j => j.id === busy).payload.place, '', 'the one that is being made stays as it is'); assert.match((await part(P1, busy, 'rules')).join(' '), /NO LOCATION IS SET/);
    const P2 = await open(waits); assert.deepEqual((await part(P2, waits, 'inputs')).map(x => x.name).filter(n => /^location/.test(n)), ['location-1.jpg', 'location-2.jpg']); assert.match((await part(P2, waits, 'rules')).join(' '), /every picture is in the kitchen in the location photos/);
    await sendStills(db, get, P2, waits); r = await get(P2 + '/done?job=' + waits + CHECKED + '&video_url=' + enc(WEB + '/final.mp4')); assert.deepEqual([r.status, r.j.questions.map(q => q.key)], [409, ['location']]); r = await get(P2 + '/done?job=' + waits + CHECKED + ',location&video_url=' + enc(WEB + '/final.mp4')); assert.equal(r.status, 200);
    /* another place later: the next video, not this one */
    await app('session.lena.x', { action: 'me_set', places: [{ id: KIT.id, kind: 'kitchen', photos: names }, { id: 'p-3a2b3c4d', kind: 'kitchen', style: 'bright' }], place: 'p-3a2b3c4d' }); const next = (await app('session.lena.x', FOOD)).j.id; assert.equal(db.jobs.find(j => j.id === next).payload.place, 'p-3a2b3c4d'); assert.equal(db.jobs.find(j => j.id === waits).payload.place, KIT.id);
    const tk = (await app('session.lena.x', TALK)).j.id; assert.equal(db.jobs.find(j => j.id === tk).payload.place, 'like');
    r = await app('session.lena.x', { action: 'me_set', places: [] }); assert.ok(names.every(n => !db.files[LENA + '/me/' + n]), 'a deleted place leaves the store'); assert.equal((await app('session.ana.x', { action: 'me_set', places: [] })).status, 403); assert.equal(said.length, 0);
  });
});
test('the function: three voices to listen to, one tap keeps one for good; others on request; what the assistant reports never overrides the choice', async () => {
  const db = world(); db.web['/a.mp3'] = [Buffer.concat([Buffer.from('ID3'), Buffer.alloc(40)]), 'audio/mpeg']; db.web['/b.mp3'] = [Buffer.concat([Buffer.from([0xFF, 0xFB, 0x90, 0x00]), Buffer.alloc(40)]), 'audio/mpeg'];
  await withWorld(db, async ({ app, get }) => {
    db.me[LENA] = { photos: [], voice: { who: 'woman', type: '' }, sample: null, used: { name: 'Old', id: '', kind: 'fitting' } }; const id = (await app('session.lena.x', FOOD)).j.id, P = (await app('session.lena.x', { action: 'pass_open', job: id })).j.url, one = (await get(P)).j.jobs[0], st = async () => (await get(P + '/status?job=' + id)).j.voice;
    assert.match(one.now, /has not chosen a voice yet: offer them three/); assert.ok(one.send_back.voices.offer.startsWith(P + '/voices?job=' + id)); assert.deepEqual(await st(), { chosen: null, offered: [], wants_others: false });
    let r = await get(P + '/voices?job=' + id + '&name=Ember&url=' + enc(WEB + '/page')); assert.equal(r.status, 400); assert.match(r.j.note, /does not hold a sound/); assert.equal((await get(P + '/voices?job=' + id)).status, 400);
    r = await get(P + '/voices?job=' + id + '&name=Ember&id=v1&about=calm&url=' + enc(WEB + '/a.mp3') + '&name=Slate&id=v2&about=deep&url=' + enc(WEB + '/b.mp3')); assert.equal(r.status, 200); assert.deepEqual(r.j.offered, ['Ember', 'Slate']);
    let o = (await app('session.lena.x', { action: 'jobs_pull' })).j.offer; assert.deepEqual(o.list.map(x => [x.name, x.about, /\.mp3\?token=/.test(x.url), 'path' in x]), [['Ember', 'calm', true, false], ['Slate', 'deep', true, false]]); assert.deepEqual((await st()).offered, ['Ember', 'Slate']);
    await app('session.lena.x', { action: 'me_set', others: true }); assert.equal((await st()).wants_others, true); r = await get(P + '/voices?job=' + id + '&name=Juniper&id=v3&url=' + enc(WEB + '/a.mp3')); assert.deepEqual(await st(), { chosen: null, offered: ['Juniper'], wants_others: false });
    assert.equal((await app('session.lena.x', { action: 'me_set', pick: 'Nobody' })).status, 409); r = await app('session.lena.x', { action: 'me_set', pick: 'Juniper' }); assert.deepEqual([r.j.me.used.name, r.j.me.used.chosen, r.j.me.offer], ['Juniper', true, null]); assert.ok(r.j.me.used.url, 'it can be heard again'); assert.deepEqual(await st(), { chosen: { name: 'Juniper', id: 'v3' } });
    r = await get(P + '/voices?job=' + id + '&name=Ember&url=' + enc(WEB + '/a.mp3')); assert.deepEqual([r.status, r.j.chosen.name], [200, 'Juniper'], 'no second question');
    await sendStills(db, get, P, id); await get(P + '/done?job=' + id + CHECKED + '&voice=Other&voice_kind=fitting&video_url=' + enc(WEB + '/final.mp4')); assert.equal(db.me[LENA].used.name, 'Juniper');
    /* somebody else's file can never be played through this */
    db.me[LENA].used.path = 'someone-else/x.mp3'; assert.equal((await app('session.lena.x', { action: 'me_get' })).j.me.used.url, '');
    db.me[LENA].used = null; const id2 = (await app('session.lena.x', FOOD)).j.id, P2 = (await app('session.lena.x', { action: 'pass_open', job: id2 })).j.url; r = await get(P2 + '/voices?job=' + id2 + '&picked=Ember'); assert.equal(r.status, 200); assert.deepEqual([db.me[LENA].used.name, db.me[LENA].used.chosen], ['Ember', true], 'chosen in the chat counts too');
    r = await get(P2 + '/put?job=' + id2 + '&name=voice-1.mp3'); assert.ok(r.j.put_to['voice-1.mp3']);
  });
});
test('the function: a finished talking video is not taken before somebody watched it with its sound', async () => {
  const db = world(); db.web['/talk.mp4'] = [mp4({ sec: 16 }), 'video/mp4']; await withWorld(db, async ({ app, get }) => {
    const id = (await app('session.lena.x', TALK)).j.id, P = (await app('session.lena.x', { action: 'pass_open', job: id })).j.url; await get(P); await sendStills(db, get, P, id, 1); const v = '&video_url=' + enc(WEB + '/talk.mp4');
    let r = await get(P + '/done?job=' + id + '&kind=preview&checked=person,place,framing,behaviour,broll,no_magic_props,clothes,real&words=' + enc(WORDS) /* 30 Dec 2026: with its words */ + v); assert.equal(r.status, 200, JSON.stringify(r.j)); await app('session.lena.x', { action: 'job_approve', id }); const s = (await get(P + '/status?job=' + id)).j; assert.deepEqual(s.check_official.map(c => c.key), ['speech', 'words', 'voice', 'person', 'no_magic_props', 'behaviour']); /* 30 Dec 2026: the keys stand with their questions, the address no longer holds the yes to all of them. Before: the whole list, ready to copy. */ assert.match(s.send_back.needs, /^&checked=<the keys of check_official you can honestly answer with yes, with commas: all 6 are needed>/);
    r = await get(P + '/done?job=' + id + '&kind=official' + v); assert.equal(r.status, 422) /* 31 Dec 2026: the parts are asked for first. Before: 409 */; await sendParts(db, get, P, id, 16); r = await get(P + '/done?job=' + id + '&kind=official' + v); assert.equal(r.status, 409); assert.equal(r.j.questions.length, 6) /* 31 Dec 2026 (late): 'no_magic_props'. Before: without it. */; assert.match(r.j.note, /Watch the whole video with its sound/); assert.equal(db.jobs[0].state, 'approved');
    /* 31 Dec 2026 (DECISIONS.md "Every part of a talking video is checked by itself"): every part comes and passes first. Before: the ticked list was enough. */
    r = await get(P + '/done?job=' + id + '&kind=official&checked=speech,words,voice,person,no_magic_props,behaviour' + SYNC(16) /* evening: the joined one is looked at too */ + v); assert.equal(r.status, 200); db.jobs[0].state = 'approved';
    r = await get(P + '/done?job=' + id + '&kind=official&checked=speech,words,voice,person,no_magic_props,behaviour' + SYNC(16) /* evening: the joined one is looked at too */ + v); assert.equal(r.status, 200); assert.equal(r.j.state, 'official_ready');
  });
});
test('a connected assistant can offer voices as well, and reads the choice in job_status', async () => {
  const got = [], store = { voices: async (id, o) => { got.push(o); return { ok: true, note: 'kept' }; }, jobStatus: async () => ({ id: 'x', state: 'working', payload: CC.leanOf(food({ place: '' }, null)), me: { used: { name: 'Ember', id: 'v1', chosen: true } } }) }, id = '00000000-0000-4000-8000-000000000001';
  const r = await CC.run('voices_offer', { job_id: id, voices: [{ name: 'Ember', url: WEB + '/a.mp3' }] }, { rc: RX, store }); assert.equal(r.data.ok, true); assert.equal(got[0].list.length, 1); const s = await CC.run('job_status', { job_id: id }, { rc: RX, store }); assert.deepEqual(s.data.voice, { chosen: { name: 'Ember', id: 'v1' } });
  assert.deepEqual([CC.sniff(Buffer.concat([Buffer.from('ID3'), Buffer.alloc(20)])).ext, CC.sniff(Buffer.concat([Buffer.from([0, 0, 0, 0]), Buffer.from('ftypM4A '), Buffer.alloc(20)])).ext, CC.sniff(Buffer.concat([Buffer.from('RIFF0000WAVE'), Buffer.alloc(20)])).ext, CC.sniff(mp4({ sec: 5 })).kind], ['mp3', 'm4a', 'wav', 'video']);
});

/* ---------------- the store and the page ---------------- */
test('the store: bounded, the service role only, only a waiting video without a place is touched', () => {
  for (const re of [/jsonb_array_length\(places\) <= 4/, /pg_column_size\(places\) <= 3000/, /place ~ '\^p-\[0-9a-f\]\{8\}\$'/, /revoke all on function public\.studio_me\(uuid,jsonb\) from public, anon, authenticated;/, /revoke all on function public\.studio_job_place\(uuid,text,text\) from public, anon, authenticated;/, /j\.uid = p_uid and j\.kind = p_kind and j\.state = 'queued' and j\.payload->>'place' = ''/]) assert.match(SQL, re); assert.equal((SQL.match(/security definer set search_path = ''/g) || []).length, 2); assert.doesNotMatch(SQL, /create policy/i);
});
test('the page: the place is asked once, on the person\'s own tap; without one the video\'s page says so with a way to add it; one voice plays at a time', () => {
  assert.match(ME, /askP = o\.place !== false && !ME\.places\.length && !ls\(PL\)/); assert.match(ME, /if \(o\.quiet \|\| \(rest && !askP\)\) return/); assert.match(ME, /if \(askP\) ls\(PL, '1'\)/); assert.match(ME, /j\.payload\.place !== ''\) return ''/, 'an older video, or one like another video, shows nothing');
  assert.match(ME, /var was = AUI; hush\(\);/); assert.match(ME, /onClose: function \(\) \{ hush\(\);/); assert.match(HO, /W\.StudioMe\.placeNote\(j\)/); assert.match(HO, /W\.StudioMe\.placeNote\(j, true\)/); assert.match(HO, /W\.StudioMe\.offerHTML\(\)/); assert.match(R('studio/connect.js'), /W\.StudioMe\.tookOffer\(j\.offer\)/);
  const css = R('studio/connect.css'); assert.match(css, /\.me-chips button\{min-height:44px/); assert.match(css, /\.me-vp\{[^}]*width:48px;height:48px;[^}]*border-radius:14px/, 'no circle'); assert.match(css, /\.me-offer:empty\{display:none\}/);
  assert.match(FN, /b\.place = CC\.placeFor\(await meRow\(me\.uid\), kind, kind === "talk_video" && !!b\.like, typeof b\.where === "string" \? b\.where : ""\);/); for (const f of ['DECISIONS.md', 'DATA_CONTRACTS.md', 'TESTING.md', 'SCREEN_MAP.md', 'ARCHITECTURE.md']) assert.ok(R(f).includes('studio_me_place_20261229') || R(f).includes('Your place, your voice'), f);
});
