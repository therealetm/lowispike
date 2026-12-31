/* A link posted to For You becomes a recipe by itself (31 Dec 2026, the owner: "when someone sends their own link ... it doesn't get turned
   into what you made ... For them, it's just to take the link, to put it in there, to post. That's it."). DECISIONS.md "your link becomes a
   recipe". The database part runs for real in tools/sqltest/fy_recipes.mjs. */
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const R = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8'), C = require('../video-recipes.js'), VR = R('video-recipes.js'), SQL = R('supabase/tx/fy_recipes_20261231.sql'), TX = R('supabase/functions/tx/index.ts');
const raw = (id, url, o) => Object.assign({ id, url, n: 'Bowl', by: 'lena.kocht', img: 'https://abc.supabase.co/storage/v1/object/public/media/tiktok/7300000000000000' + id + '.jpg', ing: [{ n: 'Ei', q: '2' }, { n: 'Lachs', q: '1' }], e: ['Egg', 'Salmon'], steps: ['Eins tun.', 'Zwei tun.'] }, o);
const L = C.clean([raw(101, 'https://vm.tiktok.com/ZAAA/', { p: true }), raw(102, 'https://www.tiktok.com/@tom/video/7300000000000000102'), raw(103, 'https://www.instagram.com/reel/Cabc12345/', { p: true, img: '' }), raw(104, 'https://evil.example/tiktok.com/x')]);

test('the recipe behind a post: by the video\'s number, whatever link was used, or by the same link; nothing else', () => {
  assert.deepEqual(L.map(x => x.id), ['101', '102', '103']); const f = (url, meta) => (C.forPost({ url, meta }, L) || {}).id;
  assert.equal(f('https://vm.tiktok.com/ZAAA/?k=1'), '101'); assert.equal(f('https://www.tiktok.com/@lena.kocht/video/7300000000000000101'), '101'); assert.equal(f('https://vm.tiktok.com/OTHER/', { vid: '7300000000000000102' }), '102');
  assert.equal(f('https://www.instagram.com/reel/Cabc12345/?igsh=1'), '103'); assert.equal(f('https://vm.tiktok.com/NEW/', { vid: '7300000000000000999' }), undefined); assert.equal(f('https://youtube.com/watch?v=1'), undefined); assert.equal(C.forPost({ url: '' }, L), null);
});
test('what a member posted is never posted a second time as LOWiSPIKE, but it can be cooked in the Kitchen', () => {
  const p = C.posts(L, C.START + 9 * 864e5); assert.deepEqual(p.map(x => x.vr), ['102']); assert.equal(C.asRecipe(L[0]).n, 'Bowl');
});
test('the button stands under the member\'s own post; the list is asked again only for fresh links, at most every 15 minutes', () => {
  assert.match(R('index.html'), /\(window\.LowiVideoRecipes \? LowiVideoRecipes\.chip\(p\) : ""\)/); assert.match(VR, /var x = p && p\.vr \? get\(p\.vr\) : forPost\(p, list\(\)\);/); assert.match(VR, /p\.ts > o\.at - 2 \* 36e5 && Date\.now\(\) - o\.at > 15 \* 60000\) load\(true\)/);
});
test('the limits, and who posted stays closed; the hidden list asks nobody\'s assistant', () => {
  assert.match(SQL, /today >= 40/); assert.match(SQL, />= 5 then continue/); assert.match(SQL, /revoke all on public\.fy_recipe_asks from public, anon, authenticated;/); assert.match(SQL, /insert into public\.knowledge_hidden/); assert.doesNotMatch(SQL.slice(SQL.indexOf('video_recipes_list')), /user_id|fy_recipe_asks/);
  assert.match(TX, /const NOBODY = "00000000-0000-0000-0000-000000000000";/); const h = TX.slice(TX.indexOf('async function hear(')); assert.ok(h.indexOf('job.owner === NOBODY') < h.indexOf('helper(job.owner'), 'before any assistant is asked');
});
