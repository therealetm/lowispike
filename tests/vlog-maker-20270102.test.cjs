'use strict';
/* 2 Jan 2027 (DECISIONS.md "The vlog is made by our own program, and a preview says what it is"). A vlog came back as a slideshow with two lines of
   text, was taken as finished, and its owner thought the preview was the video. Now studio/vlog/vlog.py lays on every word and sum, every meal has
   to come as a moving clip, and every preview says on itself that it is one. Fixture people only. */
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path'), { spawnSync } = require('child_process');
const ROOT = path.join(__dirname, '..'), R = f => fs.readFileSync(path.join(ROOT, f), 'utf8'), C = require('../studio/connect-core.js'), { world, withWorld, mp4 } = require('./studio-world.cjs');
const P = (n, kcal, carbs, eur, min) => ({ n, kcal, carbs, eur, min }), DAY = [{ slot: 'b', u: P('Croissant', 420, 48, 1.9, 5), f: P('Cottage cheese rolls', 320, 6, 1.4, 5) }, { slot: 'd', u: P('Burger', 1100, 105, 9.5, 10), f: P('Burger bowl', 620, 12, 4.1, 20) }];
const enc = encodeURIComponent, WEB = 'https://cdn.lena-kocht.example', WHO = 'session.lena.x';

test('the file for the program: both halves, every number of every meal, and the sums of exactly these meals, in three languages', () => {
  for (const lang of ['en', 'de', 'es']) {
    const f = C.dayJobOf({ day: DAY }, { lang }).film; assert.deepEqual(f.meals.map(m => [m.u.n, m.f.n]), [['Croissant', 'Cottage cheese rolls'], ['Burger', 'Burger bowl']]);
    for (const h of ['u', 'f']) for (const k of ['kcal', 'carbs', 'eur', 'min']) assert.ok(Math.abs(f.meals.reduce((a, m) => a + m[h].add[k], 0) - f.sum[h][k]) < .001, h + k);
    for (const k of ['title', 'un', 'fr', 'turn', 'est', 'before', 'after', 'so_far', 'mark', 'only', 'back']) assert.ok(f.words[k], k); assert.match(f.words.back, /LOWiSPIKE/);
    assert.ok(f.words.back.includes(C.t('pvYes', lang).split(':')[0]), 'the film names the very button: ' + lang); assert.match(f.meals[0].u.a, /420 kcal/); assert.match(f.meals[0].u.b, /48 g/); assert.match(f.meals[0].u.c, /5 min/);
  }
});
test('the word of the program: the same sum in both, another one for another day, another half or another step', () => {
  const j = C.dayJobOf({ day: DAY }, { lang: 'en' }), py = R('studio/vlog/vlog.py'), a = C.dayWord(j, 'preview'); assert.match(a, /^cut-[0-9a-f]{8}$/); assert.notEqual(a, C.dayWord(j, 'official')); assert.notEqual(a, C.dayWord(C.dayJobOf({ day: DAY.slice().reverse() }, { lang: 'en' }), 'preview'));
  const part = py.slice(py.indexOf('    h = 2166136261'), py.indexOf("    print(json.dumps({'ok': True")).replace(/^ {4}/gm, ''), r = spawnSync('python3', ['-c', "film={'id':'" + j.film.id + "'};mode='preview'\n" + part + "print('cut-%08x' % h)"], { encoding: 'utf8' });
  if (r.error) return; assert.equal(r.stdout.trim(), a); assert.equal(spawnSync('python3', ['-c', 'import ast,sys;ast.parse(open(sys.argv[1]).read())', path.join(ROOT, 'studio/vlog/vlog.py')]).status, 0);
});
test('the program: marks every preview, refuses still pictures as clips, and its parts are there', () => {
  const py = R('studio/vlog/vlog.py'); for (const k of ['label', 'title', 'turn', 'totals']) assert.match(py.slice(py.indexOf('def ' + k + '(')).split('\ndef ')[1 - 1], /if preview: banner\(d, film\)/, k);
  assert.match(py, /if prev: piece\(None, go_back\(film\)/); assert.match(py, /A still picture is not a video/); assert.match(py, /moves\(s, length\(s\)\) < STILL/); /* 2 Jan 2027, later: with the real sound of every clip, and a goal look says what it is */ assert.match(py, /No sound in: /); assert.match(py, /film\['words'\]\.get\('goal'\)/); for (const f of ['hand.ttf', 'big.ttf', 'LICENSES.txt']) assert.ok(fs.statSync(path.join(ROOT, 'studio/vlog', f)).size > 1000, f);
  assert.equal(C.DAY.v, +/VERSION, FPS, W, H = (\d+)/.exec(py)[1]); assert.ok(C.DAY.maker.endsWith('/studio/vlog/vlog.py'));
});
test('the job: the assistant draws nothing, never sends half of it, and no picture stands in for a clip', () => {
  const j = C.dayJobOf({ day: DAY }, { lang: 'en' }), t = JSON.stringify(j), m = C.makeOf ? C.makeOf(j, { stills: [] }).join(' ') : R('studio/connect-core.js'); assert.match(t, /laid on by our program, never by you/); assert.match(t, /ALWAYS BEFORE AND AFTER/); assert.match(t, /python3 vlog\.py preview film\.json/);
  assert.match(m, /EVERY MEAL IS A REAL VIDEO CLIP/); assert.match(m, /No picture stands in for a clip, ever/); assert.ok(!('loop' in C.dayJobOf({ day: DAY, loop: 15 }, {})));
});
test('at the function: no preview without the program, no finished film before every clip is here, then the Kitchen says it is a real one', async () => {
  const db = world(); await withWorld(db, async ({ app, get }) => {
    const made = (await app(WHO, { action: 'job_create', kind: 'day_film', day: DAY, lang: 'en', key: 'd1', me: false })).j, job = made.id, U = (await app(WHO, { action: 'pass_open', job })).j.url, full = C.fullOf(db.jobs[0].payload, null), keys = full.check.map(c => c.key).join(','), last = C.officialChecksOf(full).map(c => c.key).join(',');
    assert.ok(!db.jobs[0].payload.loop); const film = (await get(U + '/part?job=' + job + '&name=film')).j; assert.deepEqual(film.film, full.film);
    for (let i = 1; i <= 4; i++) { db.web['/s' + i + '.png'] = db.web['/s' + i + '.png'] || [Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.alloc(3000, i)]), 'image/png']; await get(U + '/done?job=' + job + '&name=still-' + i + '.png&image_url=' + enc(WEB + '/s' + i + '.png')); }
    db.web['/pre.mp4'] = [mp4({ sec: 26 }), 'video/mp4']; let r = await get(U + '/done?job=' + job + '&kind=preview&checked=' + keys + '&video_url=' + enc(WEB + '/pre.mp4')); assert.equal(r.status, 409); assert.match(r.j.note, /not made with our program/); assert.doesNotMatch(JSON.stringify(r.j), /cut-[0-9a-f]{8}/, 'the word is never told');
    r = await get(U + '/done?job=' + job + '&kind=preview&checked=' + keys + ',' + C.dayWord(full, 'preview') + '&video_url=' + enc(WEB + '/pre.mp4')); assert.equal(r.status, 200, JSON.stringify(r.j)); assert.equal(db.jobs[0].state, 'preview_ready');
    assert.equal((await app(WHO, { action: 'job_approve', id: job })).status, 200); r = await get(U); assert.match(r.j.make.join(' '), /vlog\.py official film\.json/); assert.match(r.j.approved_material.film, /name=film$/); assert.deepEqual(r.j.clips.missing, [1, 2, 3, 4]);
    db.web['/off.mp4'] = [mp4({ sec: 22, more: 'o' }), 'video/mp4']; const send = () => get(U + '/done?job=' + job + '&kind=official&checked=' + last + ',' + C.dayWord(full, 'official') + '&video_url=' + enc(WEB + '/off.mp4'));
    r = await send(); assert.equal(r.status, 422, JSON.stringify(r.j)); assert.equal(r.j.error, 'clips_missing'); assert.deepEqual(r.j.missing_clips, [1, 2, 3, 4]); assert.equal(db.jobs[0].state, 'approved');
    for (let i = 1; i <= 4; i++) { db.web['/c' + i + '.mp4'] = [mp4({ sec: 4, more: 'c' + i }), 'video/mp4']; r = await get(U + '/done?job=' + job + '&kind=clip&name=clip-' + i + '.mp4&video_url=' + enc(WEB + '/c' + i + '.mp4')); assert.equal(r.status, 200, JSON.stringify(r.j)); }
    r = await get(U + '/done?job=' + job + '&kind=official&checked=' + last + '&video_url=' + enc(WEB + '/off.mp4')); assert.equal(r.status, 409, 'not without the program'); r = await send(); assert.equal(r.status, 200, JSON.stringify(r.j)); const f = (await app(WHO, { action: 'day_film' })).j.film; assert.ok(f.done && !f.pics);
    delete db.jobs[0].reports.official.cut; assert.equal((await app(WHO, { action: 'day_film' })).j.film.pics, true, 'one from before is only pictures');
  });
});
test('a preview says what it is before anything else, and the assistant sends the person back, in a voice note too', () => {
  for (const l of ['en', 'de', 'es']) { assert.match(C.t('pvLead', l), /only|nur|solo/); assert.match(C.t('pvYes', l), /^(Approve|Freigeben|Aprobar): /); assert.ok(C.t('pvLeadS', l, { n: 'N' }).includes(C.t('pvYes', l).split(':')[0])); }
  const h = R('studio/handoff.js'); assert.match(h, /return '<section class="ho-only"><h2>' \+ esc\(t\('pvLead'\)\)/); const d = C.passDoc('https://db.example', 'a'.repeat(43), {}).write_to_them; assert.match(d, /This is only the preview/); assert.match(d, /Open LOWiSPIKE and tap Approve/); assert.match(d, /As a voice note too, if you can/);
});
test('the Kitchen says in words what one sees: this now, that instead, tell more right below; a film of pictures is not called finished', () => {
  const k = R('eat-kitchen.js'); assert.match(k, /half\(usualPic\(r\.x\), 'baN'/); assert.match(k, /half\(pic\(r\.alt\.id\), 'baB'/); assert.match(k, /esc\(t\('baS'\)\)/); assert.match(k, /const addHTML = /);
  assert.ok(k.indexOf('v.done && v.pics && f.day') < k.indexOf("v.url && v.done) return '<section") && k.indexOf('v.done && v.pics && f.day') > 0);
});
