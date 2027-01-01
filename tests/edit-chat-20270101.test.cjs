'use strict';
/* tests/edit-chat-20270101.test.cjs: "Edit" on a finished video (DECISIONS.md "Edit happens in the assistant's chat, and the cut stands beside the
   finished video"). One tap; the assistant cleans the video, looks for music, asks once in its chat and sends the cut back. Checked: the real
   function file against tests/studio-world.cjs, the rules, the pages' source. Fixture people only. */
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path');
const R = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8'), CC = require('../studio/connect-core.js');
const { world, withWorld, sendStills, CHECKED, FINISHED, mp4 } = require('./studio-world.cjs'), enc = encodeURIComponent, WEB = 'https://cdn.lena-kocht.example', WHO = 'session.lena.x';
const FOOD = { action: 'job_create', kind: 'food_video', title: 'Tomato rice bowl', steps: ['Rice', 'Tomatoes', 'Basil', 'Lemon'], bite: false, photo: false };
async function finished(db, app, get) {
  const job = (await app(WHO, FOOD)).j.id, P = (await app(WHO, { action: 'pass_open', job })).j.url; db.web['/off.mp4'] = [mp4({ sec: 20, more: 'official' }), 'video/mp4'];
  await sendStills(db, get, P, job, CC.fullOf(db.jobs[0].payload, null).shots.length); await get(P + '/done?job=' + job + '&kind=preview' + CHECKED + '&voice=Ember&voice_kind=fitting&images=12&video_url=' + enc(WEB + '/final.mp4'));
  await app(WHO, { action: 'job_approve', id: job }); const r = await get(P + '/done?job=' + job + '&kind=official' + FINISHED + '&video_url=' + enc(WEB + '/off.mp4')); assert.equal(r.j.state, 'official_ready', JSON.stringify(r.j)); return { job, P };
}
const films = db => db.jobs[0].files.filter(f => f.kind === 'video').map(f => f.of).sort();
test('without the tap no cut is taken; with it the link holds the video, the rules and one question, and no video is generated', async () => {
  const db = world(); await withWorld(db, async ({ app, get }) => {
    const { job, P } = await finished(db, app, get); db.web['/cut.mp4'] = [mp4({ sec: 16, more: 'cut' }), 'video/mp4'];
    let r = await get(P + '/done?job=' + job + '&kind=edited&video_url=' + enc(WEB + '/cut.mp4')); assert.notEqual(r.status, 200); assert.equal(r.j.error, 'not_asked'); assert.deepEqual(films(db), ['official', 'preview']);
    assert.equal((await app(WHO, { action: 'job_edit', id: job })).status, 200); assert.equal((await app(WHO, { action: 'job_edit', id: 'x' })).status, 400); assert.equal((await app('session.ana.x', { action: 'job_edit', id: job })).status >= 400, true);
    r = await get(P); const d = r.j.do.join('\n'), all = JSON.stringify(r.j); assert.match(r.j.now, /^YOUR PERSON TAPPED EDIT/); assert.match(r.j.finished_video, /official\.mp4$/); assert.match(d, /uses no video seconds/);
    /* 1 Jan 2027, evening: "pauses longer than 0.3 seconds" was the mistake (23 breaths cut out of a calm spoken piece). Now a cut needs a reason */
    assert.doesNotMatch(d, /pauses longer than/); assert.match(d, /CHECK EVERY CUT/); assert.match(d, /WATCH THE WHOLE CUT/); assert.match(d, /Not good\? Back to 3\. Music comes after their yes/); assert.ok(d.indexOf('SHOW IT') < d.indexOf('LOOK FOR MUSIC') && d.indexOf('LOOK FOR MUSIC') < d.indexOf('ASK ONCE'));
    assert.match(d, /inside Instagram and TikTok/); assert.match(d, /I could not get a link for this one/); assert.doesNotMatch(all, /spotify|youtube/i); assert.match(d, /[Nn]ever invent a trend/); assert.match(d, /never put it into the file/); assert.match(d, /One-word captions: yes or no/); assert.match(d, /Text on the screen: yes or no/); assert.match(d, /They never have to leave this chat/);
    assert.match(r.j.how_it_looks.text_on_screen, /centred from left to right.*Never on a face/); assert.match(r.j.how_it_looks.one_word_captions, /One single word at a time/); assert.doesNotMatch(all, /undefined|NaN|\[object/); assert.ok(all.length < 11500, 'short enough to come whole: ' + all.length);
    assert.ok(db.jobs[0].reports.edit.seen, 'the app knows that it was opened'); assert.equal(db.jobs[0].state, 'official_ready');
  });
});
test('the cut stands beside the finished video and can never replace it; sent again it takes the place of the last cut', async () => {
  const db = world(); await withWorld(db, async ({ app, get }) => {
    const { job, P } = await finished(db, app, get); db.web['/cut.mp4'] = [mp4({ sec: 16, more: 'cut' }), 'video/mp4']; db.web['/long.mp4'] = [mp4({ sec: 40 }), 'video/mp4']; db.web['/mute.mp4'] = [mp4({ sec: 15, sound: false }), 'video/mp4']; db.web['/wide.mp4'] = [mp4({ sec: 15, width: 1920, height: 1080 }), 'video/mp4']; await app(WHO, { action: 'job_edit', id: job });
    assert.equal((await get(P + '/progress?stage=editing')).status, 200); assert.equal(db.jobs[0].reports.edit.step, 'editing'); await get(P + '/progress?stage=stuck&why=' + enc('I need an answer.')); assert.equal(CC.editNews(CC.editOf(db.jobs[0]), 'en').sub, 'I need an answer.');
    const OK = '&cuts=3.2:join,11:repeat&watched=yes&shown=yes'; for (const [f, e] of [['long', 'edited_wrong_length'], ['mute', 'edited_without_sound'], ['wide', 'edited_wrong_shape']]) { const r = await get(P + '/done?kind=edited&video_url=' + enc(WEB + '/' + f + '.mp4')); assert.equal(r.status, 422, f); assert.equal(r.j.error, e); } assert.deepEqual(films(db), ['official', 'preview']);
    assert.equal((await get(P + '/put?name=official.mp4')).status, 400, 'no address that would write over the finished one'); assert.equal((await get(P + '/put?name=edited.mp4')).status, 200);
    for (const [q, e] of [['', 'cuts_missing'], ['&cuts=none&watched=yes&shown=yes', 'cuts_missing'], ['&cuts=3.2:pause&watched=yes&shown=yes', 'cut_without_reason'], ['&cuts=3.2:join&shown=yes', 'not_watched'], ['&cuts=3.2:join&watched=yes', 'not_shown'], [OK + '&song=A&song_link=' + enc('https://open.music.example/track/1'), 'wrong_song_link']]) { const r = await get(P + '/done?kind=edited&video_url=' + enc(WEB + '/cut.mp4') + q); assert.equal(r.status, 422, e); assert.equal(r.j.error, e); assert.ok(r.j.note, e); } assert.deepEqual(films(db), ['official', 'preview'], 'nothing of it was taken');
    const was = db.jobs[0].files.find(f => f.of === 'official').path; let r = await get(P + '/done?kind=official&video_url=' + enc(WEB + '/cut.mp4') + OK + '&did=' + enc('Two pauses out.') + '&song=' + enc('Warm Kitchen, Mia') + '&song_link=' + enc('https://www.instagram.com/reels/audio/123/')); assert.equal(r.status, 200, JSON.stringify(r.j)); assert.match(r.j.say, /first version is still there/);
    assert.deepEqual(films(db), ['edited', 'official', 'preview'], 'even when it calls it official'); assert.equal(db.jobs[0].files.find(f => f.of === 'official').path, was);
    const e = CC.editedOf(db.jobs[0]); assert.equal(e.did, 'Two pauses out.'); assert.equal(e.song, 'Warm Kitchen, Mia'); assert.match(e.song_link, /instagram/); assert.equal(CC.editOf(db.jobs[0]), null, 'nothing is waited for any more');
    r = await get(P + '/done?kind=edited&video_url=' + enc(WEB + '/cut.mp4') + OK); assert.equal(r.status, 200, 'a change, sent again within the day'); assert.deepEqual(films(db), ['edited', 'official', 'preview']);
    const n = (await app(WHO, { action: 'jobs_news', lang: 'de' })).j.news.find(x => /^edited\d+$/.test(x.phase)); assert.equal(n.t, 'Dein geschnittenes Video ist fertig'); assert.equal((await app(WHO, { action: 'jobs_pull' })).j.can.edit, true);
    await app(WHO, { action: 'job_look', id: job }); assert.ok(!db.jobs[0].reports.edit && db.jobs[0].reports.look, 'Retry ends an open Edit'); await app(WHO, { action: 'job_edit', id: job }); assert.ok(db.jobs[0].reports.edit && !db.jobs[0].reports.look, 'and the other way round');
    await app(WHO, { action: 'job_edit', id: job, on: false }); assert.ok(!db.jobs[0].reports.edit); assert.equal(CC.editedOf(db.jobs[0]).at, db.jobs[0].reports.edited.at);
  });
});
test('a tap counts for a day; a cut from before a new finished video counts no more; the words say only what is known', () => {
  const now = Date.now(), iso = m => new Date(now - m * 6e4).toISOString(), j = (m, x) => ({ state: 'official_ready', reports: { edit: Object.assign({ at: iso(m) }, x) } });
  assert.ok(CC.editOf(j(60), now)); assert.equal(CC.editOf(j(25 * 60), now), null); assert.equal(CC.editOf(Object.assign(j(1), { state: 'approved' }), now), null); assert.equal(CC.editOf(j(60, { done: iso(5) }), now), null); assert.ok(CC.editOf(j(60, { done: iso(5), step: 'editing', step_at: iso(1) }), now), 'a change is being made');
  assert.deepEqual(CC.stepOf(j(1), now), { n: 4, k: 'edit', mine: true }); assert.equal(CC.stepOf(j(20, { step: 'editing', step_at: iso(2) }), now).mine, false); assert.match(CC.editNews({ step: 'editing', step_at: iso(30) }, 'en', now).head, /^No news/); assert.match(CC.editNews({ step: 'editing', step_at: iso(30) }, 'en', now).sub, /^Last heard/);
  const c = o => CC.editedOf({ official_at: iso(o), files: [{ kind: 'video', of: 'edited' }], reports: { edited: { at: iso(10) } } }); assert.ok(c(30)); assert.equal(c(5), null);
  assert.deepEqual(CC.editBack({ did: '<b>x</b>', song: '', song_link: 'https://www.instagram.com/a' }).song_link, undefined); assert.equal(CC.editBack({ song: 'A', song_link: 'javascript:alert(1)' }).song_link, undefined); assert.equal(CC.editBack({ song: 'A', song_link: 'https://instagram.com.evil.example/x' }).song_link, undefined);
  for (const l of ['en', 'de', 'es']) { assert.match(CC.editSay(l, 'https://x.example/go/1'), /https:\/\/x\.example\/go\/1$/); for (const k of ['edGo', 'edGoS', 'edGoM', 'edPaste', 'edSeen', 'edWork', 'edStay', 'edOff', 'edReady', 'edNew', 'edOld', 'edPick', 'edSong', 'edFind', 'edHear', 'nx_edit', 'ntEd', 'ntEdB']) assert.doesNotMatch(CC.t(k, l, { n: 'N', x: 'y', a: 'z' }), /[{}!]|undefined/); }
});
test('the page: one tap copies and opens; the chosen version is the one that is saved and posted; the database keeps people out', () => {
  const h = R('studio/handoff.js'), s = R('studio/ai-shelf.js'); /* 1 Jan 2027, night: through the page "Copied! Now paste it", before: copy(); openApp(e); */ assert.match(h, /give\(e, textOf\(j\), \{talk: true, onOpen: function \(\) \{ if \(ST !== me\) return; me\.editAsk = false; editSet\(true\);/); assert.match(h, /function file\(j\) \{ return C\.editedOf\(j\) && !ST\.orig && film\(j, 'edited'\)/); assert.match(h, /!C\.editOf\(j, now\(\)\)\) return;/); assert.match(s, /edit: j\.ed/); assert.match(R('video-ready.js'), /!!j\.ed &&/);
  const q = R('supabase/tx/studio_job_edit_20270101.sql'); assert.match(q, /revoke all on function public\.studio_job_edit\(uuid,uuid,text,jsonb\) from public, anon, authenticated;/); assert.match(q, /if not live then return jsonb_build_object\('error','not_asked'\)/); assert.match(q, /'\/edited\.mp4' then return jsonb_build_object\('error','bad'\)/);
});
test('a silence meter is no editor: many small trims are refused; nothing to cut is a good answer; a sound opens in the app or is searched for there', () => {
  const g = (a, sec, was) => (CC.editGate(Object.assign({ watched: 'yes', shown: 'yes' }, a), sec, was) || {}).error || '', trims = Array.from({ length: 23 }, (_, i) => (i * 3 + 1) + ':empty').join(',');
  assert.equal(g({ cuts: trims }, 81.7, 91), 'breaths_cut'); assert.equal(g({ cuts: 'none' }, 91, 91), ''); assert.equal(g({ cuts: '15.0:join, 26.1:join, 90.2:tail' }, 88, 91), ''); assert.equal(g({ cuts: '40:empty,50:empty,60:empty' }, 88, 91), ''); assert.equal(g({ cuts: '12:constructor' }, 88, 91), 'cut_without_reason');
  for (const l of ['https://www.instagram.com/reels/audio/1/', 'https://vm.tiktok.com/abc/', 'https://www.tiktok.com/music/original-sound-1']) assert.equal(CC.editBack({ song: 'A', song_link: l }).song_link, l); assert.equal(CC.editBack({ song: 'A', song_link: 'https://tiktok.com.evil.example/x' }).song_link, undefined);
  assert.match(CC.t('edFind', 'de', { x: 'Warm Kitchen' }), /Such diesen Sound/); assert.match(R('studio/handoff.js'), /c\.song_link \? t\('edSong'/);
});
