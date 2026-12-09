// 5 Dec 2026: the review ask never saved (upsert needs UPDATE on user_id, members don't have it). Now: server function, drafts, re-ask.
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const R = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const js = R('review-ask.js'), sql = R('supabase/proposals/app_reviews_submit_20261205.sql');
test('reviews are saved through submit_app_review, never by a client upsert', () => {
  assert.doesNotMatch(js, /from\('app_reviews'\)\.(upsert|insert|update)/);
  assert.match(js, /c\.rpc\('submit_app_review', args\)/);
  assert.match(sql, /create or replace function public\.submit_app_review\(p_stars int, p_body text, p_voice_url text, p_transcript text, p_lang text\)/);
  assert.match(sql, /security definer/); assert.match(sql, /uid uuid := auth\.uid\(\)/);
  assert.match(sql, /revoke all on function public\.submit_app_review\(int, text, text, text, text\) from public, anon;/);
  assert.match(sql, /object\/public\/media\/' \|\| uid::text \|\| '\/review-%'/);
});
test('the draft is kept on every change and cleared only after the server confirmed', () => {
  assert.match(js, /ta\.addEventListener\('input', \(\) => \{ body = ta\.value; saveDraft\(\{ body \}\);/);
  assert.match(js, /stars = \+s\.dataset\.rvpS; saveDraft\(\{ stars \}\);/);
  assert.match(js, /if \(chunks\.length\) \{ const part = new Blob\(chunks, \{ type: mime \}\); saveBlob\(part\);/);
  const i = js.indexOf("if (!r || !r.data || !r.data.ok) throw new Error('nosave');"), j = js.indexOf('await clearDraft();');
  assert.ok(i > 0 && j > i, 'clearDraft only after the server answered ok');
  assert.match(js, /saveDraft\(\{ voiceUrl \}\)/);
  assert.match(js, /catch \(e\) \{ busy = false; saveDraft\(\{ failed: true \}\);/);
});
test('everyone who saw the broken ask and never sent is asked again; a saved review is never asked', () => {
  /* 9 Dec 2026 (pins changed, why): the old ask is withdrawn and everyone is asked once more (Emmanuel: "delete the old review request ...
     send out a new review request"). New state key; only a review sent since the new ask counts as done. */
  assert.match(js, /KEY = 'lowi\.review\.v3', OLD = 'lowi\.review\.v2'/);
  assert.match(js, /if \(r && r\.data && isNew\(r\.data\)\) \{ put\(\{ done: Date\.now\(\) \}\); return false; \}/);
  assert.match(js, /if \(hasDraft\(\) \|\| jget\(OLD\)\) return true;/);
});
test('big and simple: whole card is the button, big record, big send, both languages', () => {
  const css = R('review-ask.css');
  assert.match(css, /\.rva-go\{display:flex;flex-direction:column;align-items:center;gap:6px;min-height:120px/);
  assert.match(css, /\.rvp-rec\{justify-content:center;min-height:76px/); assert.match(css, /\.rvp-send\{display:block;width:100%;min-height:72px/);
  assert.match(js, /again: 'Neu aufnehmen'/); assert.match(js, /retry: 'Nochmal senden'/);
});
