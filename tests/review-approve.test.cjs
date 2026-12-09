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
  /* 9 Dec 2026 (pins changed, why): the two tabs are one page now. The Reviews tab used to open a second shell whose click handler
     did not know the close button, so Back did nothing there (Emmanuel: "Even the back button doesn't work"). */
  assert.match(js, /const o = shell\('fbk-inbox', t\.inbox, '<div class="fbk-tabwrap">' \+ tabs\(TAB\) \+/);
  assert.equal((js.match(/shell\('fbk-inbox/g) || []).length, 1, 'one inbox page, never a second shell for Reviews');
  assert.match(js, /c\.rpc\('app_reviews_inbox'\)/); assert.match(js, /\{ approved: true, hidden: false \} : a === 'wait' \? \{ approved: false, hidden: false \} : \{ hidden: true \}/);
  assert.match(js, /async function openInbox\(\) \{\s*const t = T\(\);\s*if \(!isOwner\(\)\) return;/);
  for (const l of ['en', 'de', 'es']) assert.match(js, new RegExp(l + ": \\{ tabFb: '"));
  assert.match(R('review-ask.js'), /once Eman has read it/);
});
