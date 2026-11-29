// 29 Nov 2026 (Emmanuel: "As an admin I should be able to approve & review these. Put it next to the feedback"): reviews wait for the
// owner's approval before they show on the website; the owner approves or hides them in a Reviews tab next to the Feedback inbox.
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const R = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
test('the website shows only approved reviews; a person cannot approve their own; a changed review waits again', () => {
  const sql = R('supabase/proposals/app_reviews_approve_20261129.sql');
  assert.match(sql, /where r\.approved and not r\.hidden/);
  assert.match(sql, /if not public\.is_app_owner\(\) then new\.approved := false;/);
  assert.match(sql, /new\.body is distinct from old\.body or new\.voice_url is distinct from old\.voice_url or new\.stars is distinct from old\.stars then new\.approved := false;/);
  assert.match(sql, /where public\.is_app_owner\(\) order by r\.approved asc/);
});
test('Reviews is a tab next to Feedback in the owner inbox, with Approve and Hide, three languages', () => {
  const js = R('feedback.js');
  assert.match(js, /const o = shell\('fbk-inbox', t\.inbox, tabs\('fb'\) \+/);
  assert.match(js, /c\.rpc\('app_reviews_inbox'\)/); assert.match(js, /\{ approved: true, hidden: false \} : \{ hidden: true \}/);
  assert.match(js, /if \(!isOwner\(\)\) return;\n        const t = T\(\), o = shell\('fbk-inbox fbk-revs'/);
  for (const l of ['en', 'de', 'es']) assert.match(js, new RegExp(l + ": \\{ tabFb: '"));
  assert.match(R('review-ask.js'), /once Eman has read it/);
});
