'use strict';
/* 29 Dec 2026, late night (DECISIONS.md "Your face and your voice, never a stranger's"): the owner's brief after the first real test with an
   assistant: the preview is the frames of the real video, the person in it comes from the app, the voice fits them or is their own.
   Checked here: the shot list and the check (studio/connect-core.js), the REAL function file with the photos and the voice against
   tests/studio-world.cjs, the SQL's own guards, the two account deletions, the page's words and its rules (studio/me.js).
   Not checked here: how a real assistant's pictures look, and whether it can copy a voice. Fixture people only. */
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), R = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const CC = require('../studio/connect-core.js'), { world, withWorld, sendStills, CHECKED, LENA, BASE, mp4 } = require('./studio-world.cjs');
const ME = R('studio/me.js'), FN = R('supabase/functions/studio-mcp/index.ts'), SQL = R('supabase/tx/studio_me_20261229.sql'), CSS = R('studio/connect.css'), PAGE = R('studio/index.html');
const PH = ['photo-0a1b2c3d.jpg', 'photo-1a2b3c4d.jpg'], WHO = { photos: PH.map(name => ({ name })), voice: { who: 'woman', type: 'INTJ' }, sample: { name: 'voice-0a1b2c3d.wav', sec: 34 }, used: null };
const job = (o, me) => CC.foodJobOf(Object.assign({ title: 'Eggs and potatoes', steps: ['Eggs', 'Potatoes', 'Tuna'], photo: true }, o), { lang: 'de', app: 'https://lowispike.com/ai/app-de.webp', me }), all = j => j.rules.join('\n');
const FOOD = { action: 'job_create', kind: 'food_video', title: 'Eggs and potatoes', steps: ['Eggs', 'Potatoes', 'Tuna'], bite: false, photo: true }, WEB = 'https://cdn.lena-kocht.example', enc = encodeURIComponent;

/* ---------------- 1. the pictures ---------------- */
test('the shots: 10 to 14 pictures in cooking order, whatever is on the plate; the bite first, the parts, the work, the plate, the app, empty last', () => {
  for (const app of ['', 'https://lowispike.com/ai/app-en.webp']) for (const alone of [false, true]) for (let n = 1; n <= 9; n++) {
    const l = CC.shotsOf('Bowl', Array.from({ length: n }, (_, i) => 'Part' + (i + 1)), { alone, app }), text = l.map(x => x.picture).join(' ');
    assert.ok(l.length >= 10 && l.length <= 14, n + ' parts: ' + l.length); l.forEach((x, i) => { assert.equal(x.n, i + 1); assert.equal(x.file, 'still-' + (i + 1) + '.png'); });
    assert.match(l[0].picture, /first bite/); assert.match(l[1].picture, /side by side on the worktop/); assert.match(l[l.length - 1].picture, /empty/); for (let i = 1; i <= n; i++) assert.ok(text.includes('Part' + i), 'nothing on the plate is forgotten');
    assert.equal(/payload\.app\.picture/.test(text), !!app); if (alone) assert.doesNotMatch(text, /\b(they|their|person|mouth|smile|hands?)\b/i); else assert.deepEqual([...new Set(l.map(x => x.view))].sort(), ['front', 'hands'], 'two camera views, no more');
    assert.equal((text.match(/chalk/g) || []).length, 1, 'chalk in one picture');
  }
});
test('the rules: the preview is the real video standing still, one look, chalk in one picture, the app never drawn, and every picture looked at', () => {
  const j = job({}, WHO), r = all(j);
  for (const re of [/THE PREVIEW IS THE REAL VIDEO, STANDING STILL/, /not a slideshow, not a cartoon and not a product shoot/, /in the middle of an action while somebody really cooks/, /Only two camera views: "front"/, /nothing floats, no hands or tools that cannot be/, /make still-1 first and check it/, /payload\.look word for word into every prompt/, /CHALK only in still-2/, /arrow ON the thing it names/, /never turns a picture into a drawing/, /no captions or subtitles, no stick figure/, /THE PHONE \(still-\d+\) is ONE picture, made in one go by your picture maker with payload\.app\.picture as a reference/ /* 30 Dec 2026: a screen laid onto the phone afterwards always showed. Before: "Never let the picture maker draw an app screen". */, /Never paste or track an app screen onto a finished picture or a video/, /good enough to post on its own in a carousel/, /Every approved picture is the first frame of its shot/]) assert.match(r, re);
  assert.match(j.look, /same clothes in every picture/); assert.match(j.look, /ordinary home kitchen/); assert.match(j.look, /no studio light/);
  /* the script rules did not move */
  assert.match(j.rules[0], /^THE WORDS ARE A VIRAL TEXT, NOT THE DISH\./); assert.match(j.rules[1], /never name the dish/); assert.match(j.rules[2], /No diary and no "Day 1, Day 2"\. No health claims/); assert.match(r, /NO PRICES, no calories, no protein, no scores/);
  /* 30 Dec 2026: and the phone, when the app is shown. Before: without 'phone'. */ /* 31 Dec 2026: and the assistant's own look at all of them side by side (row). Before: without 'row'. */ assert.deepEqual(j.check.map(c => c.key), ['person', 'hands', 'food', 'order', 'row', 'phone', 'real']); assert.deepEqual(job({ me: false }, WHO).check.map(c => c.key), ['person', 'food', 'order', 'row', 'phone', 'real']);
});
test('the check: not without every answer, not with too few pictures; the same picture twice counts once', () => {
  const j = job({}, WHO), n = k => Array.from({ length: k }, (_, i) => 'still-' + (i + 1) + '.png'), keys = j.check.map(c => c.key);
  assert.equal(CC.gateOf(j, WHO, n(10), keys), null); assert.equal(CC.gateOf(j, WHO, n(12), keys.join(',')), null);
  let g = CC.gateOf(j, WHO, n(9), keys); assert.deepEqual([g.stills, g.needs, g.missing.length], [9, 10, 0]); assert.match(g.say, /9 of at least 10 are here/);
  g = CC.gateOf(j, WHO, n(12), 'person,food'); assert.deepEqual(g.missing.map(c => c.key), ['hands', 'order', 'row', 'phone', 'real']); assert.match(g.say, /make that picture again/); assert.ok(CC.gateOf(j, WHO, n(12), ''));
  assert.equal(CC.gateOf(j, WHO, n(5).concat(n(5), ['collage.png', 'source-card.png']), keys).stills, 5);
  assert.deepEqual(CC.slotsOf(j).filter(x => /^still-/.test(x)), j.shots.map(s => s.file), 'one address for every shot');
  assert.deepEqual(['collage.png', 'still-10.png', 'source-card.png', 'still-2.png', 'still-0a1b2c3d.jpg'].sort((a, b) => CC.picRank(a) - CC.picRank(b)), ['still-2.png', 'still-10.png', 'still-0a1b2c3d.jpg', 'collage.png', 'source-card.png'], 'the app shows them in the order of the video');
});

/* ---------------- 2. the person ---------------- */
test('the person: their own photos by name, exactly them in every picture and on every hand; without a photo nobody is invented', () => {
  const j = job({}, WHO); assert.deepEqual(j.inputs, ['food.jpg', 'person-1.jpg', 'person-2.jpg', 'voice.wav']); assert.deepEqual(j.person.photos, ['person-1.jpg', 'person-2.jpg']);
  for (const re of [/inputs\/person-1\.jpg/, /the same face, the same skin tone/, /Hands are their hands: the same skin tone/, /Never younger, slimmer, heavier or older, never a lookalike, never another ethnicity or gender/, /thrown away and made again, never sent/, /Never guess a face/]) assert.match(all(j), re);
  for (const none of [job({}, null), job({}, { photos: [] }), job({ me: false }, WHO)]) { assert.match(all(none), /NO PERSON IS IN THIS VIDEO/); assert.match(all(none), /no face, no body and no hands/); assert.match(all(none), /Never invent a person/); assert.ok(!none.inputs.some(x => /^person/.test(x))); }
  assert.deepEqual(CC.meOf({ photos: [{ name: '../../x.jpg' }, { name: 'photo-0a1b2c3d.png' }, 'photo-0a1b2c3d.jpg', 5], sample: { name: 'voice-1.wav' }, voice: { who: 'robot', type: 'XXXX' } }), { photos: ['photo-0a1b2c3d.jpg'], who: '', type: '', sample: null, used: null, places: [], place: '', offer: null }, 'only names this app made');      /* night: and the places and the offered voices. Before: without them. */
  assert.deepEqual(CC.meOf(CC.meOf(WHO)), CC.meOf(WHO), 'read twice it is the same: the voice got lost on the way once'); assert.equal(CC.voiceOf(CC.meOf(WHO), 'de').sound, 'a woman\u2019s voice');
});

/* ---------------- 3. the voice ---------------- */
test('the voice: from what the person said, in their language, never random; their own only from their sample; the one they chose again', () => {
  const v = (m, l) => CC.voiceOf(m, l || 'en'); assert.match(v({ voice: { who: 'woman', type: 'ENFP' } }, 'es').rule, /It is a woman\u2019s voice, speaks Spanish/); assert.match(v({ voice: { who: 'man' } }).rule, /Never a random voice, never one that does not fit this person/);
  assert.notEqual(v({ voice: { who: 'man', type: 'ENFP' } }).feel, v({ voice: { who: 'man', type: 'ISTJ' } }).feel); assert.match(v({}).rule, /ask them that one question before anything is spoken/);
  const own = v(WHO, 'de'); assert.equal(own.sample, 'voice.wav'); assert.match(own.rule, /they agreed that it is copied for their own videos and for nothing else/); assert.match(own.rule, /if you can do that for free\. If you cannot, say so and do not pretend/);
  /* night: "take that same voice again" was read as "take that same sound", and the person never chose it. Now a voice they did not choose is only one of three to listen to, and a chosen one is a name. Before: "Their last video had the voice Ember (v1): take that same voice again". */
  const last = { voice: { who: 'man' }, used: { name: 'Ember', id: 'v1', kind: 'fitting' } }; assert.match(v(last).rule, /THE PERSON CHOOSES IT THEMSELVES, and has not yet/); assert.match(v(last).rule, /one of them is "Ember" \(v1\), which their last video had/); assert.equal(v(last).choose, true); assert.doesNotMatch(JSON.stringify(v(last)), /use_again|same voice again/);
  last.used.chosen = true; assert.match(v(last).rule, /THE VOICE is "Ember" \(v1\)\. The person listened to it and chose it: take exactly this one/); assert.match(v(last).rule, /never the sound of an earlier video/ /* 30 Dec 2026: the sound of the approved preview may go under its own finished food video. Before: "never the same sound file". */); assert.deepEqual(v(last).chosen, { name: 'Ember', id: 'v1' });
  assert.match(v(Object.assign({}, WHO, { used: { name: 'Ember', kind: 'fitting' } })).rule, /stand-in; copy their own voice if you can by now/);
  const rep = CC.reportOf({ voice: 'Ember', voice_kind: 'own', voice_id: 'v 1/<x>' }); assert.equal(rep.voice, 'Ember'); assert.equal(rep.voice_kind, 'own'); const rows = CC.costOf({ sec: 60, voice: 'Ember', voice_kind: 'own' }, 'preview', 'de').rows; assert.ok(rows.some(r => /Stimme/.test(r[0]) && /Ember/.test(r[1])), 'the person reads which voice it was');
});

/* ---------------- the real function file ---------------- */
test('the function: photos and voice go up once, go along with every open job, and are gone from it the moment they are deleted', async () => {
  const db = world();
  await withWorld(db, async ({ app, get, said }) => {
    let r = await app('session.lena.x', { action: 'me_get' }); assert.equal(r.status, 200); assert.deepEqual(r.j.me.photos, []);
    const names = []; for (let i = 0; i < 2; i++) { r = await app('session.lena.x', { action: 'me_add', what: 'photo' }); assert.match(r.j.name, /^photo-[0-9a-f]{8}\.jpg$/); assert.ok(r.j.url.startsWith(BASE + '/storage/v1/object/upload/sign/studio-assistant/' + LENA + '/me/' + r.j.name)); names.push(r.j.name); }
    r = await app('session.lena.x', { action: 'me_set', photos: names }); assert.deepEqual(r.j.me.photos, [], 'a photo that never arrived does not count'); for (const n of names) db.files[LENA + '/me/' + n] = { bytes: 9 };
    for (const ext of ['exe', '', '../x', 'svg']) assert.equal((await app('session.lena.x', { action: 'me_add', what: 'voice', ext })).status, 400, ext);
    const vn = (await app('session.lena.x', { action: 'me_add', what: 'voice', ext: 'wav' })).j.name; db.files[LENA + '/me/' + vn] = { bytes: 9 };
    r = await app('session.lena.x', { action: 'me_set', sample: { name: vn, sec: 34 } }); assert.equal(r.status, 400); assert.equal(r.j.error, 'no_yes'); assert.equal(db.me[LENA].sample, null, 'no voice without the person\'s yes');
    r = await app('session.lena.x', { action: 'me_set', photos: names, voice: { who: 'woman', type: 'INTJ' }, sample: { name: vn, sec: 34 }, yes: true }); assert.equal(r.j.me.photos.length, 2); assert.ok(db.me[LENA].sample.yes_at, 'when they said yes is kept');
    const id = (await app('session.lena.x', FOOD)).j.id; db.files[LENA + '/' + id + '/in/food.jpg'] = { bytes: 1 }; const P = (await app('session.lena.x', { action: 'pass_open', job: id })).j.url;
    /* 29 Dec 2026, evening (DECISIONS.md "The assistant gets what the rules assume"): the long parts of a job are small pages of their own; put together again here. Before: all on one page. */
    const whole = async () => { const o = (await get(P)).j.jobs[0]; for (const x of o.read_first) { const v = (await get(x.open)).j[x.name]; if (x.name === 'inputs') o.inputs = v; else o.payload[x.name] = v; } return o; };
    let j = await whole(); assert.deepEqual(j.inputs.map(x => x.name).sort(), ['food.jpg', 'person-1.jpg', 'person-2.jpg', 'voice.wav']); assert.equal(j.payload.voice.sound, 'a woman\u2019s voice'); assert.match(j.payload.rules.join(' '), /34 seconds/);
    assert.ok(j.send_back.names.includes('still-' + j.payload.shots.length + '.png'), 'a name for the last shot too'); assert.ok((await get(P + '/put?job=' + id + '&name=still-' + j.payload.shots.length + '.png')).j.put_to['still-' + j.payload.shots.length + '.png'], 'and an address');
    r = await app('session.lena.x', { action: 'me_set', photos: [names[1]] }); assert.ok(!db.files[LENA + '/me/' + names[0]], 'a deleted photo leaves the store'); j = await whole(); assert.deepEqual(j.payload.person.photos, ['person-1.jpg']); assert.ok(j.inputs.find(x => x.name === 'person-1.jpg').url.includes(names[1]));
    /* the preview: refused with the questions, taken when checked; the voice it had is kept for the next one */
    await sendStills(db, get, P, id, 9); r = await get(P + '/done?job=' + id + CHECKED + '&video_url=' + enc(WEB + '/final.mp4')); assert.equal(r.status, 409); assert.deepEqual([r.j.error, r.j.pictures_here, r.j.pictures_needed], ['not_checked_yet', 9, 10]);
    await sendStills(db, get, P, id, 10); r = await get(P + '/done?job=' + id + '&video_url=' + enc(WEB + '/final.mp4')); assert.equal(r.status, 409); /* 30 Dec 2026: and the phone. Before: 5. 31 Dec: and the row. Before: 6. */ assert.equal(r.j.questions.length, 7); assert.equal(db.jobs[0].state, 'working');
    r = await get(P + '/done?job=' + id + CHECKED + '&voice=Ember&voice_kind=own&voice_id=v1&images=12&videos=0&credits=0&money=0&video_url=' + enc(WEB + '/final.mp4')); assert.equal(r.status, 200); assert.equal(r.j.state, 'preview_ready'); assert.equal(db.me[LENA].used.name, 'Ember');
    /* another kind of voice: the old one is not taken again */
    r = await app('session.lena.x', { action: 'me_set', voice: { who: 'neutral', type: '' } }); assert.equal(r.j.me.used, null);
    /* nobody else, and nothing left */
    assert.equal((await app('session.ana.x', { action: 'me_get' })).status, 403); r = await app('session.lena.x', { action: 'me_clear' }); assert.deepEqual([r.j.me.photos.length, r.j.me.sample], [0, null]); assert.ok(!Object.keys(db.files).some(k => k.includes('/me/')));
    j = await whole(); assert.match(j.payload.rules.join(' '), /NO PERSON IS IN THIS VIDEO/); assert.equal(said.length, 0, 'nothing is logged');
  });
});
test('the function: a talking video has the same voice and the extra photos, and its preview is checked too', async () => {
  const db = world();
  await withWorld(db, async ({ app, get }) => {
    db.files[LENA + '/me/' + PH[0]] = { bytes: 1 }; db.me[LENA] = { photos: [{ name: PH[0] }], voice: { who: 'woman', type: '' }, sample: null, used: null };
    const id = (await app('session.lena.x', { action: 'job_create', kind: 'talk_video', title: 'Me', text: 'My granola lasts all week', say: 'typed', lang: 'de' })).j.id; db.files[LENA + '/' + id + '/in/you.jpg'] = { bytes: 1 };
    const P = (await app('session.lena.x', { action: 'pass_open', job: id })).j.url, part = async n => (await get(P + '/part?job=' + id + '&name=' + n)).j[n]; assert.deepEqual((await part('inputs')).map(x => x.name).sort(), ['person-1.jpg', 'you.jpg']); assert.match((await part('rules')).join(' '), /a woman\u2019s voice, speaks German/);
    /* evening: its picture is there before the preview, as for a cooking video, and one more question (the clothes; place and framing only where there is a reference). Before: no picture asked for, ['person', 'real']. */
    let r0 = await get(P + '/done?job=' + id + '&checked=person,clothes,real&video_url=' + enc(WEB + '/final.mp4')); assert.equal(r0.status, 409); assert.deepEqual([r0.j.error, r0.j.pictures_needed], ['not_checked_yet', 1]); await sendStills(db, get, P, id, 1);
    let r = await get(P + '/done?job=' + id + '&video_url=' + enc(WEB + '/final.mp4')); assert.equal(r.status, 409); assert.deepEqual(r.j.questions.map(q => q.key || String(q).split(':')[0]), ['person', 'clothes', 'real']); r = await get(P + '/done?job=' + id + '&checked=person,real&video_url=' + enc(WEB + '/final.mp4')); assert.equal(r.status, 409); r = await get(P + '/done?job=' + id + '&checked=person,clothes,real&video_url=' + enc(WEB + '/final.mp4')); assert.deepEqual([r.status, r.j.error, r.j.seconds, r.j.seconds_min, r.j.seconds_max], [422, 'preview_wrong_length', 20, 3, 13], 'evening: twenty seconds for six words');
    db.web['/short.mp4'] = [mp4({ sec: 5 }), 'video/mp4']; r = await get(P + '/done?job=' + id + '&checked=person,clothes,real&video_url=' + enc(WEB + '/short.mp4')); assert.equal(r.status, 200);
  });
});

/* ---------------- the store ---------------- */
test('the store: one row a person, the service role only, bounded, a sample never without the yes; both account deletions empty the folder', () => {
  assert.match(SQL, /create table if not exists public\.studio_assistant_me/); assert.match(SQL, /enable row level security/); assert.match(SQL, /yes_at/); assert.match(SQL, /revoke all on function public\.studio_me[^;]*from public, anon, authenticated/); assert.match(SQL, /grant execute on function public\.studio_me[^;]*to service_role/); assert.doesNotMatch(SQL, /create policy/i, 'no way in for a browser');
  assert.match(SQL, /audio\/wav/); for (const f of ['delete-my-account', 'owner-delete-account']) { const t = R('supabase/functions/' + f + '/index.ts'); assert.match(t, /async function removeStudio\(/, f); assert.match(t, /mediaLeft \+= await removeStudio\(/, f); }
  assert.ok(R('scripts/sync-connect-core.cjs')); assert.match(FN, /CC\.PERS\.sound/);
});

/* ---------------- the page ---------------- */
function words() { const vm = require('vm'), W = { STUDIO: { L: 'en', esc: s => String(s) }, StudioConnectCore: CC, StudioPages: { get() { } }, StudioConnect: {} }; W.window = W; W.document = { addEventListener() { }, querySelectorAll: () => [] }; W.navigator = {}; W.URL = URL; vm.createContext(W); vm.runInContext(ME, W); return W.StudioMe; }
test('the page: every word in three languages, plain, the assistant only by its placeholder, the yes said in the text itself', () => {
  const T = words()._T, NAMES = ['esum', 'edualc', 'tpgtahc', 'inimeg', 'sbalnevele', 'dleifsggih'].map(s => s.split('').reverse().join(''));
  for (const k of Object.keys(T)) { assert.equal(T[k].length, 3, k); for (const x of T[k]) { assert.ok(x.trim(), k); assert.ok(!/—|\b(MCP|API|upload|clone|sample|token|server|prompt|model)\b/i.test(x), k + ': ' + x); for (const n of NAMES) assert.ok(!x.toLowerCase().includes(n), k); } }
  for (const n of NAMES) assert.ok(!ME.toLowerCase().includes(n), 'no name in the file');
  assert.match(T.read[0], /It may be copied for my cooking videos and for nothing else/); assert.match(T.read[1], /darf für meine Kochvideos nachgemacht werden und für nichts anderes/); assert.match(T.read[2], /Se puede copiar para mis vídeos de cocina y para nada más/);
  for (const i of [0, 1, 2]) { const n = T.read[i].split(/\s+/).length; assert.ok(n >= 55 && n <= 85, 'about half a minute aloud: ' + n); assert.match(T.ownS[i], /\{n\}/, 'who copies it, and that it may not work for free'); }
});
test('the page: nothing opens by itself, no recording before the tick, not under 18, a deleted photo is not taken again by itself, and it is loaded', () => {
  assert.match(ME, /if \(!ST\.yes\) return say\('voice', t\('yesFirst'\)\);\n    var md/); assert.match(ME, /if \(k === 'note'\) \{ if \(!ST\.yes\) return say\('voice', t\('yesFirst'\)\);/); assert.match(ME, /if \(minor\(\)\) return o \+/); assert.match(ME, /yes: true\}/);
  assert.match(ME, /ls\(NO, '1'\); return work\('photo'/); assert.match(ME, /if \(face && !ME\.photos\.length && !ls\(NO\)\)/); assert.equal((ME.match(/open\(\{ask: true/g) || []).length, 1); assert.match(ME, /if \(o\.quiet \|\| /, 'the daily video asks nothing');
  assert.match(ME, /if \(n > 1\) throw new Error\('many'\); if \(n === 0 && !ME\.photos\.length\) throw new Error\('noFace'\);/); assert.doesNotMatch(ME, /step\.then\([^\n]*firstOf\(pr\)/, '1 Jan 2027, night: the profile picture is never taken by itself (before: only when it showed one face)');
  assert.match(ME, /ST\.voice1 \? voiceHTML\(\) \+ \(ST\.needFace === false \? '' : facesHTML\(\)\)/, 'a room that has the photo already is asked for the voice only');
  assert.doesNotMatch(ME, /console\.|S\.toast/); const at = s => { const i = PAGE.indexOf(s); assert.ok(i > 0, s); return i; }; assert.ok(at('<script src="connect.js?v=') < at('<script src="me.js?v=') && at('<script src="me.js?v=') < at('<script src="handoff.js?v='));
  for (const f of ['vision_bundle.mjs', 'face_landmarker.task']) assert.ok(fs.existsSync(path.join(ROOT, 'vendor/mediapipe-0.10.14', f)), f);
  assert.match(CSS, /\.me-pic img,\.me-pick img\{[^}]*aspect-ratio:3\/4[^}]*border-radius:14px/, 'upright cards, no circles'); assert.match(CSS, /\.me-del\{[^}]*min-height:44px/);
  const HO = R('studio/handoff.js'); assert.match(HO, /C\.picRank\(f\.name\)/); assert.match(HO, /if \(k === 'pics'\) return savePics\(\);/); assert.match(R('studio/remix.js'), /me\.ready\(\{face: false, place: place === true\}\)/); /* night: and where it is filmed, when nothing says so. Before: only {face: false}. */ assert.match(R('studio/connect.js'), /W\.StudioMe\.ready\(\{quiet: true\}\)/);
  for (const f of ['DECISIONS.md', 'SCREEN_MAP.md', 'ARCHITECTURE.md', 'DATA_CONTRACTS.md', 'TESTING.md']) assert.ok(R(f).includes('studio/me.js'), f);
});
