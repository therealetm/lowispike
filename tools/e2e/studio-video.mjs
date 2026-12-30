/* A whole video, from the tap to the finished film, on the real server code (studio-world.mjs) with real MP4 files (ffmpeg), as a paying
   member and as one the owner let in: the free preview uses no video time, the OK books what the finished one needs, too much is said
   before anything starts, 15 seconds are one tap away, a preview can be changed without a trip to a chat. By hand: see studio-world.mjs. */
import fs from 'fs'; import os from 'os'; import path from 'path'; import { execFileSync } from 'child_process'; import { world } from './studio-world.mjs';
setTimeout(() => { console.log('stopped after ' + (process.env.MAX || 100) + ' s'); process.exit(2); }, (process.env.MAX || 100) * 1000);
let fails = 0; const ok = (c, m, x) => { if (!c) { fails++; console.log('FAIL', m, x === undefined ? '' : JSON.stringify(x).slice(0, 500)); } else console.log('ok  ', m); };
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'film-')), FF = (a) => execFileSync('ffmpeg', ['-nostdin', '-y', '-v', 'error', ...a]);
const film = (sec) => { const f = path.join(tmp, sec + '.mp4'); if (!fs.existsSync(f)) FF(['-f', 'lavfi', '-i', 'color=c=0x335544:s=1080x1920:r=5:d=' + sec, '-f', 'lavfi', '-i', 'sine=f=220:d=' + sec, '-c:v', 'libx264', '-preset', 'ultrafast', '-c:a', 'aac', '-shortest', '-movflags', '+faststart', f]); return fs.readFileSync(f); };
FF(['-f', 'lavfi', '-i', 'color=c=0x886644:s=1080x1920', '-frames:v', '1', path.join(tmp, 'p.png')]); FF(['-i', path.join(tmp, 'p.png'), path.join(tmp, 'p.jpg')]); const PNG = fs.readFileSync(path.join(tmp, 'p.png')), JPG = fs.readFileSync(path.join(tmp, 'p.jpg'));
const w = await world({ log: !!process.env.LOG }), get = (u) => fetch(u).then((r) => r.json()), F = globalThis.fetch;
const say = 'Nobody told me soup could be this fast. I cut one carrot and one onion, I forgot the salt twice, and ten minutes later my whole kitchen smelled like Sunday.';
/* the assistant: opens the one address, does what the pages say, sends the files */
async function maker(url) {
  const m = { url }, put = async (name, buf, type) => { const r = await get(url + '/put?job=' + m.id + '&name=' + name), to = (r.put_to || {})[name]; if (!to) throw new Error('no address: ' + JSON.stringify(r).slice(0, 300)); const z = await F(to, { method: 'PUT', headers: { 'Content-Type': type, 'x-upsert': 'true' }, body: buf }); if (!z.ok) throw new Error('put ' + z.status); };
  m.page = await get(url); m.id = m.page.jobs ? m.page.jobs[0].id : m.page.job.id;
  m.preview = async (sec, words) => {
    const pg = await get(url), j = pg.jobs[0], part = (n) => get(url + '/part?job=' + m.id + '&name=' + n); m.job = j; m.shots = (await part('shots')).shots; m.rules = (await part('rules')).rules; const keys = (await part('check')).check.map((c) => c.key);
    const stills = Array.isArray(m.shots) ? m.shots.length : 1; await get(url + '/progress?job=' + m.id + '&stage=images');
    for (const n of ['source-card.png', 'collage.png', ...Array.from({ length: stills }, (_, i) => 'still-' + (i + 1) + '.png')]) { await put(n, PNG, 'image/png'); await get(url + '/done?job=' + m.id + '&uploaded=' + n); }
    await put('preview.mp4', film(sec), 'video/mp4'); return get(url + '/done?job=' + m.id + '&kind=preview&uploaded=preview.mp4&checked=' + keys.join(',') + '&words=' + encodeURIComponent(words || say) + '&voice=Mia&images=9&videos=0&credits=0&money=0');
  };
  m.status = (wait) => get(url + '/status?job=' + m.id + (wait ? '&wait=' + wait : ''));
  m.official = async (sec, used) => { const st = await m.status(); m.offer = st; await put('official.mp4', film(sec), 'video/mp4'); return get(url + '/done?job=' + m.id + '&kind=official&uploaded=official.mp4&checked=' + (st.check_official || []).map((c) => c.key).join(',') + '&images=0&videos=3&video_seconds=' + used); };
  return m;
}
for (const [name, what] of [['lena', 'the \u20ac99 member'], ['tom', 'the member who was let in']]) {
  console.log('--- ' + what); const api = (action, b) => w.call(name, 'studio-mcp', { action, ...b }), pull = async () => (await api('jobs_pull')).body;
  const left = async () => { const p = (await api('plan')).body.plan; return 45 - p.used.reduce((a, x) => a + x.sec, 0); }, jobOf = async (id) => (await pull()).jobs.find((j) => j.id === id);
  const send = async (b, files) => { const r = (await api('job_create', b)).body; if (!r.id) throw new Error('not made: ' + JSON.stringify(r)); for (const u of r.uploads || []) await F(u.url, { method: 'PUT', headers: { 'Content-Type': 'image/jpeg' }, body: JPG }); return maker((await api('pass_open', { job: r.id })).body.url); };
  ok(await left() === 45, 'a new week: 45 s');
  let m = await send({ kind: 'food_video', title: 'Soup', steps: ['carrots', 'onion', 'broth'], bite: false, photo: true, me: false }), r = await m.preview(41), j = await jobOf(m.id);
  ok(j && j.state === 'preview_ready', 'food video: the preview is here', r); ok(await left() === 45, 'it used no video time'); ok(j.sec.need === 15 && j.sec.all === 41 && j.sec.can === 'loop', '15 of its 41 s will move', j.sec); ok(j.reports.preview.film > 40 && j.reports.preview.film < 42, 'the length is measured, not told');
  const hears = m.status(20); await new Promise((z) => setTimeout(z, 300)); r = await api('job_approve', { id: m.id, sure: false }); ok(r.status === 200 && r.body.state === 'approved', 'the OK', r.body); const st = await hears;
  ok(st.approved && st.video_seconds.at_most === 15, 'the assistant hears it by itself, and that 15 s are all', st.video_seconds || st); ok(/ONLY 15 SECONDS/.test(JSON.stringify(st.make)), 'and how that is done'); ok(await left() === 30, '15 s booked, 30 left');
  r = await m.official(41, 15); j = await jobOf(m.id); ok(j.state === 'official_ready' && await left() === 30, 'the finished film is here, 30 s left', r);
  r = (await api('job_redo', { id: m.id, why: ['sound'], sure: false })).body; ok(r.ok && await left() === 30, 'only the sound once more: no video time', r); r = await m.official(41, 0); ok((await jobOf(m.id)).state === 'official_ready', 'and back again', r);
  /* a minute of talking does not fit */
  const long = Array.from({ length: 6 }, () => say).join(' ');
  m = await send({ kind: 'talk_video', title: 'My soup', text: long, say: 'typed', seconds: 60, lang: 'en', me: false }); r = await m.preview(60, long); j = await jobOf(m.id); ok(j && j.state === 'preview_ready' && j.sec.need === 60 && j.sec.can === 'short', 'a talking video of 60 s: the preview is here', [r, j && j.sec]);
  r = await api('job_approve', { id: m.id, sure: false }); ok(r.status === 409 && r.body.error === 'over' && r.body.need === 60 && r.body.plan, 'the OK is held back: 60 s are over the week', r.body); ok((await jobOf(m.id)).state === 'preview_ready' && await left() === 30, 'nothing was started, nothing booked');
  const waits = m.status(20); await new Promise((z) => setTimeout(z, 300)); r = await api('job_again', { id: m.id, short: true }); ok(r.status === 200 && r.body.state === 'queued', 'one tap: make it 15 seconds', r.body); const ch = await waits;
  ok(ch.change && /15 seconds/.test(ch.change.what[0]) && ch.state === 'working', 'the assistant that waits for the OK hears it and goes on by itself', ch); const pg = await get(m.url); ok(pg.jobs[0].payload.seconds === 15 && pg.jobs[0].change, 'its page says 15 s now', pg.jobs[0].payload.seconds);
  r = await m.preview(15, say); ok(/THE SHORT VERSION: 15 seconds/.test(m.rules.join(' ')), 'and how many words that is'); j = await jobOf(m.id); ok(j.state === 'preview_ready' && j.sec.need === 15 && await left() === 30, 'the new preview, again for nothing', [r, j.sec]);
  r = await api('job_again', { id: m.id, why: ['look', 'other'], note: 'the blue shirt' }); ok(r.status === 200, 'something to change: said in the app'); const c2 = await m.status(); ok(c2.change && c2.change.in_their_words === 'the blue shirt', 'the assistant reads it', c2); await m.preview(15, say);
  r = await api('job_approve', { id: m.id, sure: false }); ok(r.status === 200 && await left() === 15, 'this one fits: 15 s left', r.body); await m.official(15, 15);
  /* "Always approve" stays inside the week */
  await api('always_set', { on: true }); m = await send({ kind: 'food_video', title: 'Rice', steps: ['rice', 'peas'], photo: true, me: false }); r = await m.preview(40); ok((await jobOf(m.id)).state === 'approved' && await left() === 0, 'always approve: the third goes on by itself, the week is full', r); await m.official(40, 15);
  m = await send({ kind: 'food_video', title: 'Bread', steps: ['flour', 'water'], photo: true, me: false }); r = await m.preview(40); j = await jobOf(m.id); ok(j.state === 'preview_ready' && j.reports.preview.held === true, 'the fourth waits for the person', r);
  r = await api('job_approve', { id: m.id, sure: false }); ok(r.status === 409, 'and says so first'); r = await api('job_approve', { id: m.id, sure: true }); ok(r.status === 200, 'with their second tap it is made all the same');
  r = await api('plan', { more: true }); ok(r.body.plan.more === true, 'an upgrade is one switch'); m = await send({ kind: 'food_video', title: 'Pasta', steps: ['pasta', 'basil'], photo: true, me: false }); r = await m.preview(40); j = await jobOf(m.id); ok(j.state === 'approved' && !j.sec.loop && j.sec.need === 40, 'then every picture moves and nothing is stopped', j.sec);
}
ok(w.seen.provider === 0, 'calls to any AI provider: ' + w.seen.provider); const use = await w.usage(); ok(!use.length, 'the app\'s own daily AI counters stayed at zero', use);
console.log(fails ? fails + ' FAILED' : 'all fine'); setTimeout(() => process.exit(fails ? 1 : 0), 200);
