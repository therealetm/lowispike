'use strict';
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..'), read = f => fs.readFileSync(path.join(root, f), 'utf8');
const CC = require(path.join(root, 'studio/connect-core.js'));
const RC = require(path.join(root, 'studio/remix-core.js'));

test('assistant tools include jobs + return-upload, never post/spend', () => {
  const names = CC.tools(RC).map(t => t.name);
  for (const n of ['swipe_search','swipe_get','jobs_list','upload_start','upload_complete']) assert.ok(names.includes(n), n);
  assert.ok(!names.some(n => /post|pay|spend|publish/.test(n)));
  assert.match(CC.INSTRUCTIONS, /never post/);
});

test('food job is bounded and carries the locked workflow', () => {
  /* 29 Dec 2026, late night (DECISIONS.md "Your face and your voice"): the first bite is a shot of the person, so it is there when the person's own photo is; the shots are a list of their own now. Before: one sentence in the rules, whoever was in the picture. */
  const j = CC.foodJobOf({title:'Chicken bowl', steps:['Chicken','Greens'], bite:true}, {me: {photos: ['photo-0a1b2c3d.jpg']}}), shots = j.shots.map(x => x.picture).join(' ');
  /* 29 Dec 2026, night (DECISIONS.md "Preview first, then your OK"): the words are a viral text now, the food is what you see. Before: workflow 'chalk-food-video' with a script about the dish, bite: true. */
  assert.equal(j.workflow, 'viral-words-over-food'); assert.equal(j.flow, 'preview_first');
  assert.match(j.shots[0].picture, /first bite/); assert.match(j.shots[j.shots.length - 1].picture, /empty/); assert.match(j.rules.join(' '), /no captions or subtitles, no stick figure/); assert.ok(!/\b(they|their|person|mouth|smile|hands?)\b/i.test(CC.foodJobOf({title:'Chicken bowl', steps:['Chicken']}).shots.map(x => x.picture).join(' ')), 'nobody is invented without a photo'); assert.ok(shots.length > 400);
  assert.equal(CC.foodJobOf({title:'', steps:[]}), null);
});

test('upload filenames are checked by kind', () => {
  assert.equal(CC.fileNameOf('../x/final.mp4','video'), 'final.mp4');
  assert.equal(CC.fileNameOf('final.mov','video'), '');
  assert.equal(CC.fileNameOf('01.jpg','image'), '01.jpg');
  assert.equal(CC.fileNameOf('01.mp4','image'), '');
});

test('jobs_list + upload flow through run() with a stand-in store', async () => {
  const id = '123e4567-e89b-12d3-a456-426614174000';
  const store = {
    studio: async () => ({doc:null, shared:null}), queueList: async () => [],
    jobsList: async () => [{id, kind:'food_video', state:'queued', title:'Bowl', payload:{steps:['Chicken']}, files:[]}],
    uploadStart: async (job, fn) => ({upload_url:'https://x/up', path:'u/'+job+'/'+fn}),
    deliver: async (job, o) => ({state:'preview_ready', now:'Wait for the OK.', say:'Your free preview is in LOWiSPIKE. Nothing was posted.', kept:o.files.map(f => f.path)}),      /* 29 Dec 2026, night (DECISIONS.md "Preview first, then your OK"). Before: uploadComplete -> true. */
  };
  const jobs = await CC.run('jobs_list', {}, {rc:RC, store});
  assert.equal(jobs.data.jobs[0].title, 'Bowl');
  const up = await CC.run('upload_start', {job_id:id, filename:'final.mp4', kind:'video'}, {rc:RC, store});
  assert.match(up.data.path, /final\.mp4$/);
  const done = await CC.run('upload_complete', {job_id:id, files:[{path:up.data.path, kind:'video'}]}, {rc:RC, store});
  assert.equal(done.data.state, 'preview_ready'); assert.match(JSON.stringify(done.data), /Nothing was posted/);
});

/* rewritten 29 Dec 2026, the same day (DECISIONS.md "Food video: one tap, made on the phone"; the owner: "Most people don't have
   a Muse ... If generation requires any of that, generation does not exist for 99% of users"). Before: "Make the video" itself queued
   the job for the assistant and the page said "No credits, no Google billing". Now the button films the video on the phone, and the
   assistant is one quiet line under it (askFood). Still no Google picture call in either. */
test('Make the video films on the phone; the assistant is asked from its own line; no Google call in either', () => {
  const s = read('studio/ai-media.js'), make = s.slice(s.indexOf('function makeFood'), s.indexOf('function openMade')), ask = s.slice(s.indexOf('function askFood'), s.indexOf('/* picture to picture'));
  assert.match(make, /FV\.make\(/); assert.doesNotMatch(make, /jobCreate/);
  /* 29 Dec 2026, later (the hand-off, studio/handoff.js): the assistant is asked from the page's FIRST button now. The job is made at the
     tap WITH the person's own photo beside it (jobSend, food.jpg) and the hand-off page takes over; nobody has to be connected first.
     Before: CN.jobCreate({kind: 'food_video', ...}) from a quiet line, then a toast. */
  /* 29 Dec 2026, late night (DECISIONS.md "Your face and your voice"): studio/me.js looks first whether the person's photo and voice are there; "without me" sends me: false. Before: jobSend at once. */
  assert.match(ask, /me \? me\.ready\(\) : Promise\.resolve\(\{alone: false\}\)/); assert.match(ask, /if \(FD !== fd\) return; paintFood\(\); if \(!r\) return;/);
  /* 1 Jan 2027: a recipe without a picture goes too: its name and its foods, no photo beside it */
  assert.match(ask, /if \(fd\.bare\) \{ var n = \{kind: 'food_video', title: fd\.title, steps: fd\.steps, bite: false, photo: false\}; if \(r\.alone\) n\.me = false; return W\.StudioConnect\.jobSend\(n, \{\}\); \}/);
  assert.match(ask, /\} return toBlob\(fd\.cut \|\| asUrl\(fd\.food\)\)\.then\(function \(bl\) \{ var b = \{kind: 'food_video', title: fd\.title, steps: fd\.steps, bite: false, photo: true\}; if \(r\.alone\) b\.me = false; return W\.StudioConnect\.jobSend\(b, \{'food\.jpg': bl\}\); \}\); \},/);
  assert.match(ask, /onClose: loadJobs, onGone: loadJobs\}\);/); assert.doesNotMatch(ask, /S\.toast|localStorage|CN\.open\(\)/, 'no toast into the void, no memory of having asked, no detour through the Connect page');
  assert.match(s, /if \(k === 'vmuse'\) return askFood\(\);\n\s+if \(k === 'vjob'\) return openJob\(b\.dataset\.id\);/); assert.doesNotMatch(s, /'vask'|'vaskopen'|lowi\.fv\.asked/);
  assert.ok(!/call\(\{action: 'image'/.test(make + ask));
});

test('migration: named permanent links, private bucket, jobs table', () => {
  const sql = read('supabase/tx/studio_claude_bridge_20261229.sql');
  assert.match(sql, /drop index if exists public\.studio_connect_links_one_on/);
  assert.match(sql, /studio_connect_new_named/);
  assert.match(sql, /'studio-assistant', 'studio-assistant', false/);
  assert.match(sql, /create table if not exists public\.studio_assistant_jobs/);
  assert.ok(!/grant .* to (anon|authenticated)/.test(sql));
});

test('edge: signed upload/download, job actions, assistant cannot post', () => {
  const s = read('supabase/functions/studio-mcp/index.ts');
  for (const a of ['job_create','jobs_pull','job_delete','job_posted','studio_connect_new_named','upload/sign/studio-assistant','object/sign/studio-assistant'])
    assert.ok(s.includes(a), a);
  assert.match(s, /path\.startsWith\(prefix\)/);
});

test('Studio Ready UI: preview, download, post tap, delete; add link keeps old', () => {
  const s = read('studio/connect.js');
  /* updated 29 Dec 2026 (afternoon; DECISIONS.md "Connect your AI: one Yes, then for good"): "Add another link" became "Connect
     another assistant" (one Yes instead of a pasted link). Before: t('addLink'). */
  for (const x of ['jobsHTML','data-cx="post"','data-cx="jobdel"','data-cx="offid"',"'addMore'"]) assert.ok(s.includes(x), x);
  assert.ok(!s.includes("sure('again'"));
});
