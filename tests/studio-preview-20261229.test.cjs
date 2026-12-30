'use strict';
/* 29 Dec 2026, night (DECISIONS.md "29 Dec 2026: Preview first, then your OK"). Emmanuel: "The content strategy is: take a relatable viral
   text ... and slap it over a really nice visual in our niche ... The script must NOT be about the dish." "First a FREE preview ... Only when the
   human taps Approve does the assistant generate the official video." "One-tap connect, no manual key copying." "Remove the prices
   contradiction." "Always show a progress bar with a timer." "Exactly what was spent."
   Checked here: the rules (studio/connect-core.js), the REAL function file against tests/studio-world.cjs, the SQL's own guards, the app's
   note (video-ready.js run as it is), and the pages. The SQL ran in a throwaway PostgreSQL with the function file (TESTING.md).
   Fixture people only; the "viral" texts are made up for this test. */
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.join(__dirname, '..'), R = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const CC = require('../studio/connect-core.js'), RC = require('../studio/remix-core.js'), { world, withWorld, sendStills, CHECKED, FINISHED, WORDS, KEYS, F, BASE, SRK, LENA, MP4, JPG, mp4 } = require('./studio-world.cjs');
const FN = R('supabase/functions/studio-mcp/index.ts'), SQL = R('supabase/tx/studio_job_flow_20261229.sql'), HO = R('studio/handoff.js'), CX = R('studio/connect.js'), VR = R('video-ready.js'), CSS = R('studio/connect.css');
const enc = encodeURIComponent, WEB = 'https://cdn.lena-kocht.example', ago = m => new Date(Date.now() - m * 60000).toISOString();
const S = (id, who, views, transcript, x) => Object.assign({ id, ts: 1796000000000 + views, link: 'https://www.tiktok.com/@' + who.toLowerCase() + '.example/video/70000000000000000' + id.slice(1).padStart(2, '0'), creator: who, handle: '@' + who.toLowerCase() + '.example', views, transcript }, x || {});
const SWIPE = () => [
  S('T1', 'Sam', 6200000, 'When you say you are five minutes away but you have not even left the house. I do it every single time and nobody believes me anymore. My friends tell me a different time now. And the worst part is that I still come late.'),
  S('T2', 'Ana', 3100000, 'Nobody told me that being an adult is mostly standing in the kitchen and forgetting why you came in. I open the fridge, I close it, I open it again as if something new moved in. And then I go to bed and remember exactly what it was.'),
  S('T3', 'Marco', 2400000, 'Ich habe drei Jahre lang gesagt, morgen fange ich an. Und dann habe ich einfach aufgehört, darüber zu reden. Niemand hat gefragt. Keiner hat es gemerkt. Und genau da ist es mir plötzlich leicht gefallen.'),
  S('T4', 'Tom', 9900000, 'Preheat the oven, chop the onion, add two tablespoons of olive oil and 200 grams of rice. This recipe is the only one you need this week and I promise you will make it again and again for your family.'),
  S('T5', 'Aylin', 1100000, 'The way I say I am fine and then reorganize the whole apartment at midnight. You know exactly what I mean. The sofa is on the other wall now. My cat is confused. I am confused. But I can finally sleep.'),
];
const FOOD = { action: 'job_create', kind: 'food_video', title: 'Meal prep bowls', steps: ['Rice', 'Chicken', 'Greens'], bite: false, photo: false };
const studio = l => ({ doc: { swipe: l }, at: '', shared: null });

/* ---------------- 1. the words: a viral text over the food ---------------- */
test('the 3 scripts: whole text, creator, views, language and why it fits; the strongest relatable ones, never a recipe', () => {
  const l = CC.scriptsFor(studio(SWIPE()), RC, { lang: 'de' });
  assert.deepEqual(l.map(x => x.id), ['T1', 'T2', 'T5'], 'by views and by how much anyone could say it; the recipe with the most views is not one of them');
  for (const x of l) { const src = SWIPE().find(c => c.id === x.id); assert.equal(x.script, src.transcript, 'the full text'); assert.equal(x.creator, src.creator); assert.equal(x.views, src.views); assert.equal(x.link, src.link);
    assert.ok(x.hook && src.transcript.startsWith(x.hook.replace(/ …$/, ''))); assert.ok(x.structure.opening && x.structure.ending); assert.match(x.why_it_fits, /views\. /); assert.match(x.why_it_fits, /spoken over any dish/); assert.ok(x.spoken_seconds >= 5); }
  assert.equal(l[0].original_language, 'English'); assert.match(l[0].why_it_fits, /this person speaks German/); const de = CC.scriptsFor(studio(SWIPE()), RC, { lang: 'de', n: 4 })[3]; assert.equal(de.id, 'T3'); assert.equal(de.original_language, 'German'); assert.match(de.why_it_fits, /Already in German: put it into this person\u2019s own words/);
  assert.deepEqual(CC.scriptsFor(studio(SWIPE()), RC, { lang: 'de', used: ['T1'] }).map(x => x.id), ['T2', 'T5', 'T3'], 'one they already took does not come again');
  assert.deepEqual(CC.scriptsFor(studio(SWIPE()), RC, { lang: 'de', shown: ['T1', 'T2'] }).map(x => x.id)[0], 'T5', 'offered lately: later');
});

test('the search never comes back empty-handed: a dish finds the strongest scripts by views, and the answer says so', async () => {
  const store = { studio: async () => studio(SWIPE()), queueList: async () => [] };
  for (const q of ['meal prep containers', 'zzz', 'Hähnchen mit Reis']) {
    const d = (await CC.run('swipe_search', { query: q }, { rc: RC, store })).data;
    assert.ok(d.videos.length >= 3, q); assert.equal(d.matched, 0, q); assert.ok(d.note.includes(CC.TOP_NOTE), q); const v = d.videos.map(x => x.views); assert.deepEqual(v, v.slice().sort((a, b) => b - a), q);
  }
  const hit = (await CC.run('swipe_search', { query: 'fridge' }, { rc: RC, store })).data; assert.deepEqual(hit.videos.map(x => x.id), ['T2']); assert.equal(hit.matched, 1);
});

test('the rules of a food job: translate and remix, keep the hook, never the dish; no diary, no health, and no number nobody gave', () => {
  const j = CC.foodJobOf(FOOD, { scripts: CC.scriptsFor(studio(SWIPE()), RC, { lang: 'de' }), lang: 'de', app: 'https://lowispike.com/ai/app-de.webp' }), r = j.rules.join('\n');
  assert.equal(j.scripts.length, 3); assert.equal(j.lang, 'de'); assert.equal(j.flow, 'preview_first');
  assert.match(r, /THE WORDS ARE A VIRAL TEXT, NOT THE DISH\. Pick the one of payload\.scripts that suits this person best and remix it: translate it/); assert.match(r, /natural spoken German/); assert.match(r, /keep its hook, its order and its ending/);
  assert.match(r, /never name the dish, an ingredient, a cooking step or a recipe/); assert.match(r, /Never make up a script from a formula/); assert.match(r, /No diary and no "Day 1, Day 2"/); assert.match(r, /No health claims/);
  /* item 4: groceries with prices AND no invented numbers cannot both be true */
  assert.match(r, /NO PRICES, no calories, no protein, no scores and no other numbers/); assert.doesNotMatch(r, /with prices|show the price|kcal/i);
  /* 30 Dec 2026 (DECISIONS.md "The finished video is the approved one, moving"): the phone and the app on it are one picture. Before: the real picture was laid onto the screen afterwards, and it showed. */ assert.match(r, /THE PHONE \(still-10\) is ONE picture, made in one go by your picture maker with payload\.app\.picture as a reference/); assert.match(r, /Never paste or track an app screen onto a finished picture or a video/); assert.equal(j.app.picture, 'https://lowispike.com/ai/app-de.webp');
  for (const f of ['creator', 'link', 'views', 'original hook']) assert.ok(j.source_card.fields.includes(f), f); assert.match(j.source_card.show, /Before you make anything/); assert.ok(j.source_card.fields.some(x => /remix angle/.test(x)));
  for (const l of ['en', 'de', 'es']) { const b = fs.readFileSync(path.join(ROOT, 'ai/app-' + l + '.webp')); assert.equal(b.toString('latin1', 8, 12), 'WEBP', l); assert.ok(b.length > 20000 && b.length < 200000, l); }
  assert.match(FN, /const appPicture = \(lang: unknown\) => "https:\/\/lowispike\.com\/ai\/app-" \+ CC\.langOf\(lang\) \+ "\.webp";/);
});

/* ---------------- 2. preview, OK, official video: the real function ---------------- */
test('the whole way at the function: 3 scripts in the job, preview and stills back, official refused before the OK, taken after it, both bills kept', async () => {
  const db = world(); db.swipe = SWIPE(); db.web['/s1.jpg'] = [Buffer.concat([JPG, Buffer.from('1')]), 'image/jpeg']; db.web['/s2.jpg'] = [Buffer.concat([JPG, Buffer.from('2')]), 'image/jpeg']; db.web['/off.mp4'] = [mp4({ more: 'official' }), 'video/mp4'];
  await withWorld(db, async ({ app, get, said }) => {
    const job = (await app('session.lena.x', FOOD)).j.id, P = (await app('session.lena.x', { action: 'pass_open', job })).j.url; let r = await get(P);
    /* 29 Dec 2026, evening (DECISIONS.md "The assistant gets what the rules assume"): on a small page of their own that read_first names. Before: in the page. */ assert.ok(r.j.jobs[0].read_first.some(x => x.name === 'scripts' && x.open === P + '/part?job=' + job + '&name=scripts')); assert.deepEqual((await get(P + '/part?job=' + job + '&name=scripts')).j.scripts.map(x => x.id), ['T1', 'T2', 'T5'], 'the scripts are one tap away, nothing has to be searched');
    /* more scripts, again and again, on the same address */
    for (const q of ['meal prep containers', 'late', '']) { const s = await get(P + '/search?q=' + enc(q)); assert.equal(s.status, 200); assert.ok(s.j.videos.length >= 1, q); }
    assert.equal((await get(P + '/script?id=T5')).status, 200); assert.equal((await get(P + '/script?id=nope')).status, 404);
    /* the progress reaches the person */
    r = await get(P + '/progress?job=' + job + '&stage=Generating images&done=4&of=11&left_minutes=6'); assert.equal(r.status, 200); assert.equal(r.j.stage, 'images');
    let me = (await app('session.lena.x', { action: 'jobs_pull' })).j; assert.equal(me.jobs[0].state, 'working'); assert.deepEqual([me.jobs[0].progress.stage, me.jobs[0].progress.done, me.jobs[0].progress.of, me.jobs[0].progress.left], ['images', 4, 11, 360]); assert.ok(me.now); assert.ok(String(me.jobs[0].payload.scripts[0].script).length > 100, 'the phone gets the whole text: the picker shows it before anything is made'); /* 30 Dec 2026, night (the text picker, DECISIONS.md): supersedes 'who said it, not the whole text'. Before: script was undefined here. */
    r = await get(P + '/progress?job=' + job + '&stage=dancing'); assert.equal(r.status, 400); assert.match(r.j.note, /picked_up, script, images/);
    /* the official video before the OK */
    r = await get(P + '/done?job=' + job + '&kind=official&video_url=' + enc(WEB + '/off.mp4')); assert.equal(r.status, 409); assert.equal(r.j.error, 'not_approved_yet'); assert.equal(db.jobs[0].files.length, 0);
    /* the stills one by one, then the checked preview with what it took. Before 29 Dec 2026, late night: the preview first, unchecked. */
    await sendStills(db, get, P, job);
    r = await get(P + '/done?job=' + job + '&kind=preview' + CHECKED + '&voice=Ember&voice_kind=fitting&video_url=' + enc(WEB + '/final.mp4') + '&images=11&videos=0&credits=0&money=0&account=Lena&script=T1'); assert.equal(r.status, 200); assert.equal(r.j.state, 'preview_ready'); assert.equal(r.j.still_missing, undefined);
    for (const p of ['/s1.jpg', '/s2.jpg', '/s2.jpg']) { r = await get(P + '/done?job=' + job + '&image_url=' + enc(WEB + p)); assert.equal(r.status, 200, p); assert.equal(r.j.state, 'preview_ready'); }
    assert.equal(db.jobs[0].files.length, 13, 'one video, ten shots and two more stills (the same one twice is one)');
    me = (await app('session.lena.x', { action: 'jobs_pull' })).j; const rep = me.jobs[0].reports.preview; assert.equal(rep.images, 11); assert.equal(rep.videos, 0); assert.equal(rep.credits, 0); assert.equal(rep.script, 'T1'); assert.ok(rep.sec >= 1, 'the time is measured here'); assert.ok(me.jobs[0].files.every(f => /^https:\/\/db\.example\/storage\//.test(f.url)));
    r = await get(P + '/status?job=' + job); assert.equal(r.j.approved, false);
    /* only the person can say yes */
    assert.equal((await app('session.ana.x', { action: 'job_approve', id: job })).status, 403); r = await app('session.lena.x', { action: 'job_approve', id: job }); assert.equal(r.j.state, 'approved'); assert.equal(r.j.watching, true, 'the assistant looked a moment ago');
    r = await get(P + '/status?job=' + job); assert.equal(r.j.approved, true); assert.match(r.j.now, /^APPROVED/); assert.ok(db.jobs[0].official_started_at, 'being told so starts the clock of the official video');
    r = await get(P + '/done?job=' + job + '&kind=official&video_url=' + enc(WEB + '/off.mp4') + '&images=0&videos=6&credits=0&money=0'); /* 30 Dec 2026 (DECISIONS.md "The finished video is the approved one, moving"): a finished food video answers its questions too. Before: taken without. */ assert.equal(r.status, 409); assert.equal(r.j.questions.length, 5); r = await get(P + '/done?job=' + job + '&kind=official' + FINISHED + '&video_url=' + enc(WEB + '/off.mp4') + '&images=0&videos=6&credits=0&money=0'); assert.equal(r.status, 200); assert.equal(r.j.state, 'official_ready'); assert.match(r.j.say_to_your_person, /Your video is in LOWiSPIKE/);
    assert.deepEqual(db.jobs[0].files.filter(f => f.kind === 'video').map(f => f.of).sort(), ['official', 'preview'], 'both stay'); assert.equal(db.jobs[0].reports.official.videos, 6); assert.equal(db.jobs[0].reports.preview.images, 11);
    const news = (await app('session.lena.x', { action: 'jobs_news', lang: 'de' })).j; assert.equal(news.news.length, 1); assert.equal(news.news[0].phase, 'official'); assert.match(news.news[0].b, /0 Credits, 0 Geld/); assert.equal(news.states[job], 'official_ready');
    assert.equal((await get(P)).j.jobs.length, 0, 'finished: nothing waits any more'); assert.equal(said.length, 0);
    /* deleted means deleted, the stills too */
    await app('session.lena.x', { action: 'job_delete', id: job }); assert.deepEqual(Object.keys(db.files), []);
  });
});

test('"Always approve": off until the person switches it on; then a preview counts as approved, and a morning visit gets one video a day', async () => {
  const db = world(); db.swipe = SWIPE();
  await withWorld(db, async ({ app, get, raw }) => {
    const mcp = async (key, name, args) => { const m = await raw(new Request(F, { method: 'POST', headers: { 'content-type': 'application/json', accept: 'application/json, text/event-stream', authorization: 'Bearer ' + key }, body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name, arguments: args || {} } }) })); return (await m.json()).result; };
    const key = (await get((await app('session.lena.x', { action: 'pass_open' })).j.url + '/key?name=x')).j.access_token;
    assert.equal((await app('session.lena.x', { action: 'jobs_pull' })).j.always, false, 'off by default'); let r = await mcp(key, 'job_next'); assert.equal(r.structuredContent.job, null, 'off: a visit makes nothing up');
    assert.equal((await app('session.lena.x', { action: 'always_set', on: true })).j.always, true);
    r = await mcp(key, 'job_next'); const j = r.structuredContent.job; assert.ok(j && j.payload.scripts.length === 3, 'today\'s own video, with its scripts'); assert.equal(r.structuredContent.always_approve, true);
    r = await mcp(key, 'upload_complete', { job_id: j.id, phase: 'preview', video_url: WEB + '/final.mp4', images: 8, videos: 0, credits: '0', money: '0', script: 'T1' }); assert.equal(r.isError, true, 'unchecked, without pictures: not taken'); assert.equal(db.jobs[0].state, 'working');
    for (const x of j.payload.shots) db.web['/m' + x.n + '.jpg'] = [Buffer.concat([JPG, Buffer.from('m' + x.n)]), 'image/jpeg'];
    r = await mcp(key, 'upload_complete', { job_id: j.id, phase: 'preview', video_url: WEB + '/final.mp4', image_urls: j.payload.shots.map(x => WEB + '/m' + x.n + '.jpg'), image_names: j.payload.shots.map(x => x.file), checked: j.payload.check.map(x => x.key), words: WORDS /* 30 Dec 2026: with the spoken text */, images: 8, videos: 0, credits: '0', money: '0', script: 'T1' }); assert.equal(r.isError, false); assert.equal(db.jobs[0].state, 'approved'); assert.equal(db.jobs[0].approved_by, 'always');
    const go = (await mcp(key, 'job_status', { job_id: j.id })).structuredContent; assert.equal(go.approved_material.spoken_words, WORDS); assert.match(go.approval.by, /Always approve/); r = await mcp(key, 'upload_complete', { job_id: j.id, phase: 'official', checked: go.check_official.map(x => x.key), video_url: WEB + '/final.mp4', videos: 5, credits: '0', money: '0' }); assert.equal(db.jobs[0].state, 'official_ready');
    r = await mcp(key, 'job_next'); assert.equal(r.structuredContent.job, null, 'one a day'); assert.equal(db.jobs.length, 1);
  });
});

test('"your video is ready" on the phone: one push per video, to this person only, with the time and what was spent', async () => {
  const { webcrypto: C } = require('crypto'), kp = await C.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']), dh = await C.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits']);
  const b64 = b => Buffer.from(b).toString('base64url'); KEYS.N1_VAPID_JWK = JSON.stringify(await C.subtle.exportKey('jwk', kp.privateKey)); KEYS.N1_VAPID_PUB = b64(await C.subtle.exportKey('raw', kp.publicKey));
  const db = world(); db.swipe = SWIPE(); db.phones = [{ endpoint: 'https://web.push.apple.com/abc', p256dh: b64(await C.subtle.exportKey('raw', dh.publicKey)), auth: b64(C.getRandomValues(new Uint8Array(16))), lang: 'de', tz: 'UTC', tzo: 0, qs: 0, qe: 0 }];
  try {
    await withWorld(db, async ({ app, get }) => {
      const job = (await app('session.lena.x', FOOD)).j.id, P = (await app('session.lena.x', { action: 'pass_open', job })).j.url;
      await sendStills(db, get, P, job); assert.equal(db.pushed.length, 0, 'pictures alone ring nobody');
      await get(P + '/done?job=' + job + CHECKED + '&video_url=' + enc(WEB + '/final.mp4') + '&images=3&videos=0&credits=0&money=0'); await new Promise(r => setTimeout(r, 60));
      assert.equal(db.pushed.length, 1); assert.ok(db.log.some(l => l.path.startsWith('/rest/v1/n1_push?uid=eq.' + LENA)), 'only this person\'s phones');
      await get(P + '/done?job=' + job + CHECKED + '&video_url=' + enc(WEB + '/final.mp4')); await new Promise(r => setTimeout(r, 60)); assert.equal(db.pushed.length, 1, 'the same video once more: no second note');
    });
  } finally { delete KEYS.N1_VAPID_JWK; delete KEYS.N1_VAPID_PUB; }
  assert.match(FN, /if \(!okEndpoint\(p\.endpoint\) \|\| quiet\(local\(now, p\.tz, p\.tzo\)\.h/, 'never at night, and only to a phone maker\'s own address'); assert.match(R('index.html'), /q === "studio"\) \{ if \(window\.LowiVideoReady\) LowiVideoReady\.push\(\); else if \(tries < 40\) setTimeout/, 'the tap may start the app: it waits for the file');
});

/* ---------------- 3. one tap to connect ---------------- */
test('the sign-in: all four addresses on one host, and the door hands the browser on with everything it came with', async () => {
  const db = world();
  await withWorld(db, async ({ get, raw }) => {
    for (const at of ['/.well-known/oauth-authorization-server']) { const m = (await get(F + at)).j; for (const k of ['issuer', 'authorization_endpoint', 'token_endpoint', 'registration_endpoint']) assert.equal(new URL(m[k]).host, new URL(BASE).host, k); assert.equal(m.authorization_endpoint, F + '/authorize'); assert.deepEqual(m.token_endpoint_auth_methods_supported, ['none']); assert.deepEqual(m.scopes_supported, ['studio']); }
    assert.equal((await get(F + '/.well-known/oauth-protected-resource')).j.resource, F);
    const q = { response_type: 'code', client_id: 'c.abc', redirect_uri: 'https://assistant.example/cb?x=1&y=2', state: 'st/ä+=', code_challenge: 'A'.repeat(43), code_challenge_method: 'S256', resource: F, scope: 'studio' };
    const r = await raw(new Request(F + '/authorize?' + new URLSearchParams(q))); assert.equal(r.status, 302); const to = new URL(r.headers.get('location')); assert.equal(to.origin + to.pathname, CC.PAGE); for (const k of Object.keys(q)) assert.equal(to.searchParams.get(k), q[k], k); assert.equal([...to.searchParams].length, 8);
    const odd = await raw(new Request(F + '/authorize?client_id=c&evil=https://x.example&next=//x.example')); assert.deepEqual([...new URL(odd.headers.get('location')).searchParams.keys()], ['client_id'], 'only the known words travel, and never to another place');
  });
  assert.match(CC.helpDoc(BASE).connect_with_a_browser, /remote MCP server with OAuth/); assert.match(CC.helpDoc(BASE).connect_with_a_browser, /Never ask your person to copy/);
});

/* ---------------- 5 and 6. the bar, the clock, the bill ---------------- */
test('the bar: a real clock from the pick-up, the step, about how long; it says when nothing was heard for long', () => {
  const now = Date.now(), at = m => new Date(now - m * 60000).toISOString(), J = o => Object.assign({ state: 'working', created_at: at(9), started_at: at(3), seen_at: at(0), progress: { stage: 'images', done: 3, of: 9, at: at(0) } }, o);
  let b = CC.barOf(J(), now); assert.equal(b.on, true); assert.equal(b.phase, 'preview'); assert.equal(b.stage, 'images'); assert.equal(b.sec, 180); assert.ok(b.pct > 5 && b.pct < 100); assert.equal(b.quiet, 0); assert.equal(b.late, false);
  assert.ok(CC.barOf(J({ progress: { stage: 'editing', at: at(0) } }), now).pct > b.pct, 'a later step never stands before an earlier one');
  assert.equal(CC.barOf(J({ progress: { stage: 'images', left: 300, at: at(0) } }), now).expect, 480, 'its own guess counts: 3 minutes gone, 5 to go'); assert.equal(CC.barOf(J(), now, { preview: 600 }).expect, 600, 'otherwise what videos really took lately');
  b = CC.barOf(J({ started_at: at(40), seen_at: at(20), progress: { stage: 'images', at: at(20) } }), now); assert.ok(b.quiet >= 1190); assert.equal(b.late, true); assert.ok(b.pct < 100, 'never full before it is there');
  assert.equal(CC.barOf(J({ state: 'queued', started_at: null }), now).on, false); b = CC.barOf(J({ state: 'approved', approved_at: at(2), official_started_at: at(1), progress: { stage: 'video', at: at(0) } }), now); assert.equal(b.phase, 'official'); assert.equal(b.sec, 60);
  for (const st of ['preview_ready', 'official_ready', 'ready', 'posted']) assert.equal(CC.barOf(J({ state: st }), now), null, st);
  for (const [said, is] of [['picked it up', ''], ['Pictures', 'images'], ['voice-over', 'voiceover'], ['RENDERING', 'editing'], ['upload', 'uploading'], ['', ''], [null, '']]) assert.equal(CC.stageOf(said), is, String(said));
});

test('the bill: nothing spent is said plainly, something spent is said with the amount, and what was not said is never shown as 0', () => {
  const c = (rep, ph, l) => CC.costOf(rep, ph, l || 'en'), row = (x, i) => x.rows[i][1];
  let b = c({ sec: 660, images: 11, videos: 0, credits: 0, money: 0 }, 'preview'); assert.equal(b.line, 'Free preview: 0 credits, 0 money.'); assert.equal(row(b, 0), '11 min'); assert.equal(row(b, 3), '11'); assert.equal(row(b, 4), '0');
  b = c({ sec: 900, videos: 6, credits: 40, money: 3.5, currency: 'EUR' }, 'official'); assert.doesNotMatch(b.line, /nothing|Free/i); assert.match(row(b, 1), /40/); assert.equal(row(b, 2), '3.5 EUR');
  b = c({ sec: 60 }, 'official'); assert.equal(b.line, CC.t('rcHere', 'en'), 'what is certain is only what it cost here'); assert.match(b.line, /^In LOWiSPIKE/); for (const i of [1, 2, 3, 4]) assert.equal(row(b, i), CC.t('rcUnsaid', 'en'), String(i));
  assert.deepEqual(CC.reportOf({ images: '11', credits: '0', money: '-4', videos: 'many', account: '<b>Lena</b>', script: 'T1; drop', currency: 'eur' }), { images: 11, credits: 0, account: 'b Lena /b', script: 'T1drop' });
  assert.equal(CC.timeOf(45, 'de'), '45 Sek.'); assert.doesNotMatch(CC.t('ntTook', 'de', { t: CC.timeOf(45, 'de') }), /\.\./);
  /* every new word in three languages, plain */
  for (const k of Object.keys(CC.TX).filter(k => /^(pv|pg|st_|rc|al|nt|wd)/.test(k))) { const w = CC.TX[k]; assert.equal(w.length, 3, k); for (const x of w) { assert.ok(x, k); assert.doesNotMatch(x, /\b(MCP|OAuth|token|API|queue|server|billing|assistant)\b/i, k); assert.ok(!x.includes(CC.HELPER.name), k + ' says {n}'); } }
});

test('the page: bar, clock and steps while it is made; Approve and "Always approve" on the preview; the bill of both; approving is one tap and posts nothing', () => {
  for (const s of ['role="progressbar"', 'id="hoClock"', 'class="ho-steps"', "btn('yes', t('pvYes')", 'CN.alHTML()', 'class="ho-bill"', "btn('save', t('pvSave')"]) assert.ok(HO.includes(s), s);
  assert.ok(HO.indexOf("lead('pvLead') + video(v)") < HO.indexOf("btn('yes', t('pvYes')")); assert.match(HO, /action: 'job_approve', id: j\.id/); assert.equal((HO.match(/job_posted/g) || []).length, 1);
  assert.match(HO, /if \(!r\.ok && tries < 3 && navigator\.onLine !== false\) \{ pollT = setTimeout\(ask, \[700, 1500, 3000\]\[tries\+\+\]\); return; \}/, 'opened straight from the app, the Studio may still be finding out who is signed in');
  assert.match(HO, /ST\.step === 'fail' && ST\.gone\) return '<p class="cx-lead ho-lead"/, 'a video that is gone says only that'); assert.match(CSS, /\.cx-page \.ho-al\+\.cx-card\{margin-top:10px\}/);
  assert.match(CSS, /\.ho--prev \.ho-vid\{max-height:max\(220px,calc\(100dvh - 340px\)\)\}/, 'the Approve button stands in the first view'); assert.match(CX, /action: 'always_set'/); assert.match(CX, /role="switch"/);
});

test('the note in the app: once per video, only for one on its way, not over the ride, the camera, typing or the page that shows it; gone by itself', async () => {
  const run = async (o) => {
    const store = Object.assign({ 'lowi.auth': JSON.stringify({ user: { id: 'u1' }, access_token: 'k', expires_at: Date.now() / 1000 + 999 }) }, o.store || {}), asked = [], T = [], made = [], opened = [];
    const node = tag => ({ tag, style: {}, kids: [], classList: { add() { }, remove() { }, contains: () => false }, setAttribute() { }, addEventListener(k, f) { this['on' + k] = f; }, appendChild(x) { this.kids.push(x); }, remove() { this.gone = true; } });
    const D = { hidden: !!o.hidden, activeElement: o.typing ? { tagName: 'TEXTAREA' } : null, documentElement: { lang: 'en', classList: { contains: c => (o.on || []).includes(c) } }, head: node('head'), body: { appendChild: x => made.push(x) }, createElement: node, getElementById: q => (o.setup && q === 'r2ob' ? {} : null) /* 30 Dec 2026: setup is on the one sign-in page */, querySelector: () => null, addEventListener() { } };
    const W = { location: { pathname: '/', href: '' }, localStorage: { getItem: k => k in store ? store[k] : null, setItem: (k, v) => { store[k] = v; } }, sessionStorage: { getItem: () => null, setItem() { } }, LowiStudioFrame: { isOpen: () => !!o.studio, video: id => { opened.push(id); return true; } } };
    const fetch = async (u, i) => { asked.push(JSON.parse(i.body)); return { ok: true, json: async () => o.news }; };
    vm.runInNewContext(VR, { window: W, document: D, fetch, setTimeout: (f, ms) => { T.push([f, ms]); return T.length; }, clearTimeout() { }, Date, JSON, Math, String, Array, Object, Promise, Error });
    W.LowiVideoReady.look(); await new Promise(r => setImmediate(r)); await new Promise(r => setImmediate(r)); return { W, store, asked, made, opened, T };
  };
  const list = (state, at) => ({ 'lowi.studio.ai.list.v1': JSON.stringify({ u: 'u1', al: false, l: [{ id: 'j1', state, at: at || ago(5) }] }) }), news = { states: { j1: 'preview_ready' }, always: false, news: [{ id: 'j1', phase: 'preview', at: Date.now(), t: 'Your free preview is ready', b: 'Took 11 min · Free preview: 0 credits, 0 money.', w: 'Watch', x: 'Close' }] };
  let r = await run({ store: list('working'), news }); assert.equal(r.asked.length, 1); assert.equal(r.asked[0].action, 'jobs_news'); assert.equal(r.made.length, 1, 'the note is there'); assert.equal(r.made[0].id, 'lvr'); assert.ok(r.T.some(t => t[1] === 20000), 'and leaves by itself');
  r.made[0].kids[0].onclick(); assert.deepEqual(r.opened, ['j1'], 'one tap opens the video');
  const again = await run({ store: r.store, news }); assert.equal(again.made.length, 0, 'told once');
  assert.equal((await run({ news })).asked.length, 0, 'nothing on its way: nobody asks'); assert.equal((await run({ store: list('posted'), news })).asked.length, 0);
  for (const no of [{ on: ['lr-on'] }, { on: ['rd-camon'] }, { on: ['gate-up'] }, { on: ['g1-touring'] }, { typing: true }, { hidden: true }, { studio: true }, { setup: true }]) assert.equal((await run(Object.assign({ store: list('working'), news }, no))).made.length, 0, JSON.stringify(no));
  assert.match(VR, /if \(STUDIO && W\.StudioHandoff && W\.StudioHandoff\.shows && W\.StudioHandoff\.shows\(n\.id\)\) return told/); assert.match(VR, /var OFF = false/); assert.match(VR, /html\.lw-bx-on #lvr,html\.st-paged #lvr\{top:/, 'under the Back button, not behind it'); assert.match(VR, /setAttribute\('data-no-bx', '1'\)/, 'Back keeps meaning Back');
  assert.match(R('index.html'), /<script defer src="video-ready\.js\?v=[\d-]+"><\/script>/); assert.match(R('sw.js'), /STATIC\.push\("video-ready\.js"\);/); assert.match(R('studio-frame.js'), /open, close, food, video, (?:me, )?destroy/);
});

/* ---------------- the SQL's own guards ---------------- */
test('the SQL: only the function reaches it; the official video only after the OK; the time is measured by the database; one morning video a day', () => {
  const fns = [...new Set((SQL.match(/create or replace function public\.(\w+)\(/g) || []).map(s => s.replace(/.*public\.|\(/g, '')))]; for (const f of ['studio_job_deliver', 'studio_job_approve', 'studio_job_progress', 'studio_job_seen', 'studio_job_create_daily', 'studio_assistant_always', 'studio_connect_pass_key']) assert.ok(fns.includes(f), f);
  for (const f of fns) { assert.match(SQL, new RegExp('revoke all on function public\\.' + f + '\\([^)]*\\) from public, anon, authenticated'), f); if (f !== 'studio_connect_pass_live') assert.match(SQL, new RegExp('grant execute on function public\\.' + f + '\\([^)]*\\) to service_role'), f); }
  assert.ok(!/create policy/i.test(SQL)); assert.match(SQL, /if p_phase = 'official' and r\.state not in \('approved','official_ready'\) then return jsonb_build_object\('error','not_approved'/);
  assert.match(SQL, /'queued','working','preview_ready','approved','official_ready'/); assert.match(SQL, /The time is measured here, never taken from the assistant/); assert.match(SQL, /enable row level security/);
});

test('written down', () => {
  const D = R('DECISIONS.md'), i = D.indexOf('## 29 Dec 2026: Preview first, then your OK'); assert.ok(i > 0); const sec = D.slice(i, i + 9000);
  for (const w of ['viral', 'never the dish', 'Always approve', 'authorize', 'no prices', 'video-ready.js', 'studio_job_flow_20261229.sql', 'not tested with']) assert.ok(sec.toLowerCase().includes(w.toLowerCase()), w);
  for (const f of ['SCREEN_MAP.md', 'DATA_CONTRACTS.md', 'ARCHITECTURE.md', 'TESTING.md']) assert.ok(R(f).includes('video-ready.js'), f);
});
