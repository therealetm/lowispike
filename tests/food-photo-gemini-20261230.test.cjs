'use strict';
/* 30 Dec 2026 (night, Emmanuel): the Food video's "What is on your photo" step waited for Muse with a banner that promised
   "Muse looks in again in about 25 seconds" — but the app never messages the Muse, so a person could wait forever for a tiny
   job. Now: the meal-photo read runs on Gemini inside the app, in the request itself (the same key/models as food-photo);
   generation, scripts and video jobs stay with the person's own Muse. And no copy anywhere promises when an assistant will
   look in: a real Muse job says plainly that it has not been picked up yet and has ONE "Copy to Muse" button whose text is
   the ready-made wake sentence (job link + one line what to do). */
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), R = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');
const C = require('../studio/connect-core.js');

test('no misleading polling copy remains anywhere in the Studio or its server copy', () => {
  const files = fs.readdirSync(path.join(ROOT, 'studio')).filter((x) => /\.js$/.test(x)).map((x) => 'studio/' + x)
    .concat(['supabase/functions/studio-mcp/connect-core.ts', 'supabase/functions/ai-media/index.ts']);
  for (const f of files) {
    const s = R(f);
    assert.doesNotMatch(s, /looks in again in about|schaut in etwa|vuelve a mirar en unos/, f);
    assert.doesNotMatch(s, /hpSoon/, f);
  }
  /* the honest sentence exists in all three languages */
  for (const L of ['en', 'de', 'es']) assert.match(C.t('hpNotYet', L, { n: 'Muse' }), /Muse/, L);
  assert.match(C.t('hpNotYet', 'en', { n: 'Muse' }), /has not picked it up yet/);
  assert.match(C.t('hpNotYet', 'de', { n: 'Muse' }), /noch nicht abgeholt/);
});

test('the helper line and the hand-off page use the honest sentence, never a countdown promise', () => {
  const h = R('studio/helper.js'), ho = R('studio/handoff.js');
  assert.match(h, /t\('hpNotYet'\)/); assert.match(ho, /t\('hpNotYet'\)/);
  assert.doesNotMatch(h + ho, /hpSoon|timeOf\(Math\.max\(10, l\.sec/);
});

test('the photo step calls the Gemini route in ai-media plan, in the same request', () => {
  const s = R('supabase/functions/ai-media/index.ts');
  const plan = s.slice(s.indexOf('b.action === "plan"'), s.indexOf('b.action === "remix_read"'));
  assert.match(plan, /geminiRead\(String\(b\.food\)/, 'plan reads the photo with Gemini first');
  assert.match(plan, /via = "gemini"/); assert.match(plan, /via = "helper"/, 'and falls back to the assistant only when Gemini gives nothing');
  assert.match(s, /generativelanguage\.googleapis\.com\/v1beta\/models\//, 'the same Google address food-photo uses');
  assert.match(s, /Deno\.env\.get\("GEMINI_API_KEY"\)/, 'the project secret, never a key on the phone');
  assert.match(s, /fn_rate_take/, 'the read shares the food-photo daily counter');
  assert.match(s, /p_subject: uid \+ ":photo"/, 'counted as a photo read, like Scan');
  /* Gemini is for this small lookup only: no Gemini call in the image/video/remix actions */
  const rest = s.slice(s.indexOf('b.action === "remix_read"'));
  assert.doesNotMatch(rest, /geminiRead|generativelanguage/, 'no Gemini after the plan action');
  /* the answer says who read it, and the food page shows it */
  assert.match(plan, /via,/);
  const page = R('studio/ai-media.js');
  assert.match(page, /FD\.via = j\.via/); assert.match(page, /via === 'gemini'/); assert.match(page, /viaG:/);
});

test('the Copy to Muse button: one button, its label, and the sentence it copies', () => {
  const core = R('studio/connect-core.js');
  for (const L of ['en', 'de', 'es']) assert.match(C.t('hpCopy', L, { n: 'Muse' }), /Muse/, L);
  assert.strictEqual(C.t('hpCopy', 'en', { n: 'Muse' }), 'Copy to Muse');
  const h = R('studio/helper.js');
  assert.match(h, /data-sh="wake"/, 'the one button in the helper line');
  assert.match(h, /'hpCopy'/, 'labelled Copy to Muse');
  assert.match(h, /STUDIO\.copy\(core\(\)\.wakeSay\(lang\(\), WAKE\.url\)\)/, 'it copies the ready-made sentence');
  /* the sentence itself: the Studio link plus one line what to do, in the person's language */
  const say = C.wakeSay('en', 'https://example.test/go/ABC');
  assert.match(say, /https:\/\/example\.test\/go\/ABC/);
  assert.match(say, /something waits for you there\. Please open this link, do it now and send the answer back/);
  assert.strictEqual((say.match(/https?:\/\//g) || []).length, 1, 'one link, one line of instruction');
  /* and the stuck state that carries the button says it has not been picked up yet, in plain words */
  assert.match(C.t('hpStuck', 'en', { n: 'Muse' }), /has not looked in yet/);
  assert.match(core, /hpCopy:/);
});

test('the food page still gives the editable plate box, so a read can be corrected by hand', () => {
  const page = R('studio/ai-media.js');
  assert.match(page, /id="amPlate"/); assert.match(page, /function typed\(/);
});

test('exhibit A: the Send-to-Muse page may only claim an automatic pickup once THIS job was really picked up', () => {
  const h = R('studio/handoff.js');
  const auto = h.slice(h.indexOf('function autoHTML('), h.indexOf('/* one button that copies'));
  assert.match(auto, /var b = bar\(j\); if \(!b \|\| !b\.on\) return '';/, 'no running bar of this job, no auto page');
  assert.match(auto, /hoAutoOn/, 'the claim itself stays for a job that was picked up');
  /* the claim and its "you do not have to do anything" stand behind that gate, nowhere else on the page */
  assert.strictEqual((h.match(/hoAutoOn/g) || []).length, 1);
  assert.strictEqual((h.match(/hoAutoS/g) || []).length, 1);
});
