/* 19 Dec 2026, "copy their plate" (follow-meals-core.js, follow-meals.js; server: supabase/tx/follow_meals_20261219.sql, lowi-ai
   photorecipe.ts, n1-push follow.ts). The owner, 17 Dec 2026: "everyone can follow everyone else's meal prep ... post the picture of the
   food into the community ... That then gets converted into a recipe ... if you follow someone, you get a notification and see exactly
   what they cooked and what they bought". These tests pin the rules and the wiring. */
'use strict';
const test = require('node:test'), assert = require('node:assert/strict');
const fs = require('fs'), path = require('path'), { pathToFileURL } = require('url');
const ROOT = path.join(__dirname, '..'), R = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const C = require('../follow-meals-core.js'), K = require('../community-chat-core.js');
const ts = f => import(pathToFileURL(path.join(ROOT, f)).href);
const A = '00000064-0000-4000-8000-000000000100', B = '00000065-0000-4000-8000-000000000101', ME = '00000001-0000-4000-8000-000000000001';
const src = (uid, n) => 'https://vnfwmifmsfecascwaody.supabase.co/storage/v1/object/public/media/' + uid + '/meal-t' + n + 'xyz.jpg';
const row = (id, uid, who, name, lvl, at, meal) => ({ id, user_id: uid, who, body: K.mealBody(src(uid, id), name, lvl, ''), created_at: new Date(at).toISOString(), room: 'all', meal: meal || null });

test('words: every line exists in English, German and Spanish, short and without guilt or alarm', () => {
    for (const k of Object.keys(C.T)) { assert.equal(C.T[k].length, 3, k); for (const s of C.T[k]) { assert.ok(typeof s === 'string' && s.length > 0 && s.length <= 190, k); assert.doesNotMatch(s, /!|must|should|sorry|unfortunately|leider|debes|\bfail/i, k + ': ' + s); } }
    assert.equal(C.t('follow', 'de'), 'Folgen'); assert.equal(C.t('follow', 'es'), 'Seguir'); assert.equal(C.t('follow', 'fr'), 'Follow');
    assert.equal(C.t('off', 'en', { n: 'Lena' }), 'Lena has turned following off.');
});
test('the two switches say what they do: following is on and public-only, the shop is off and private', () => {
    assert.match(C.t('allowS', 'en'), /only see what you already post in the Community/);
    assert.match(C.t('shareS', 'en'), /^Off\. Your shopping stays private\.$/);
    assert.match(C.t('shareOnS', 'en'), /names of what you bought after your weekly kitchen check\. Nothing else\./);
});

test('following on the phone: follow, stop, never yourself, never a made-up id, at most 300', () => {
    const s = C.fresh();
    assert.deepEqual(C.set(s, A, 'Lena', true, false, ME, 5), { ok: true });
    assert.ok(C.isFollowing(s, A)); assert.equal(s.ids[A].n, 'Lena'); assert.equal(s.pend[A], 1, 'not sent yet: it waits');
    assert.equal(C.set(s, ME, 'Me', true, false, ME).why, 'self');
    assert.equal(C.set(s, 'bot:mateo', 'Mateo', true, false, ME).why, 'bad');
    C.set(s, A, 'Lena', true, true, ME); assert.equal(s.pend[A], undefined, 'the server took it');
    C.set(s, A, '', false, false, ME); assert.ok(!C.isFollowing(s, A)); assert.equal(s.pend[A], -1, 'the stop waits');
    C.set(s, A, 'Lena', true, false, ME); assert.equal(s.pend[A], undefined, 'follow again before the stop was sent: nothing to send');
    const full = C.fresh(); for (let i = 0; i < C.MAX_FOLLOW; i++) full.ids['00000000-0000-4000-8000-' + String(i).padStart(12, '0')] = { n: '', at: 0 };
    assert.equal(C.set(full, A, 'Lena', true, false, ME).why, 'full');
});
test('the saved list survives a bad or foreign value, and the server list wins except for what still waits', () => {
    assert.deepEqual(C.parse('not json'), C.fresh()); assert.deepEqual(C.parse(null), C.fresh());
    const p = C.parse(JSON.stringify({ ids: { [A]: { n: '<b>Lena</b>', at: 3 }, nope: { n: 'x' } }, pend: { [A]: 1, [B]: 7 } }));
    assert.deepEqual(Object.keys(p.ids), [A]); assert.equal(p.ids[A].n, 'b Lena /b'); assert.deepEqual(p.pend, { [A]: 1 });
    const s = C.fresh(); C.set(s, A, 'Lena', true, false, ME); C.set(s, B, 'Marco', true, true, ME);
    C.merge(s, [{ id: B, name: 'Marco P' }]);
    assert.ok(C.isFollowing(s, A), 'a follow that still waits stays'); assert.equal(s.ids[B].n, 'Marco P');
    const u = C.fresh(); C.set(u, A, 'Lena', true, true, ME); C.merge(u, []); assert.ok(!C.isFollowing(u, A), 'the server no longer has it (they turned following off): gone here too');
});
test('an older server is told apart from a "no"', () => {
    assert.ok(C.missing({ code: 'PGRST202', message: 'Could not find the function public.meal_follow_me in the schema cache' }));
    assert.ok(C.missing({ code: '42P01', message: 'relation "public.meal_follows" does not exist' }));
    assert.ok(C.missing(null, false), 'the fake backend answers an unknown function with false');
    assert.ok(!C.missing({ code: '42501', message: 'new row violates row-level security policy' }));
    assert.ok(C.denied({ code: '42501', message: 'new row violates row-level security policy for table "meal_follows"' }));
    assert.ok(!C.denied({ code: 'PGRST202', message: 'x' })); assert.ok(!C.denied(null));
});

test('the Following page: only followed people, only their Community meal posts, newest first, never blocked or removed people', () => {
    const rows = [row('m1', A, 'Lena', 'Salmon bowl', 'low', 1000, { items: [{ name: 'Salmon', portion: '150 g' }, { name: 'Avocado' }] }), row('m2', B, 'Marco', 'Toast', 'high', 3000), row('m3', A, 'Lena', 'Chicken salad', 'low', 2000),
        { id: 't1', user_id: A, who: 'Lena', body: 'just words', created_at: new Date(4000).toISOString(), room: 'all' },
        Object.assign(row('m4', A, 'Lena', 'Soup', 'low', 5000), { room: 'u:private' }), row('m5', ME, 'Me', 'Mine', 'low', 6000)];
    const o = { meal: K.meal, following: id => id === A, hide: () => false, me: ME };
    const list = C.meals(rows, o);
    assert.deepEqual(list.map(c => c.id), ['m3', 'm1']);
    assert.deepEqual(list[1].items, [{ n: 'Salmon', q: '150 g' }, { n: 'Avocado', q: '' }]); assert.equal(list[1].lvl, 'low'); assert.equal(list[1].name, 'Salmon bowl'); assert.equal(list[1].by, 'Lena');
    assert.deepEqual(C.meals(rows, Object.assign({}, o, { hide: id => id === A })), [], 'a blocked, removed or bot account shows nothing');
    assert.deepEqual(C.meals(rows.filter(r => r.id !== 'm3'), o).map(c => c.id), ['m1'], 'a deleted post is simply no longer there');
    /* a picture that claims to be someone else's (the link carries another account id) is not a meal of that person */
    assert.deepEqual(C.meals([{ id: 'x', user_id: A, who: 'Lena', body: K.mealBody(src(B, 'x'), 'Stolen', 'low', ''), created_at: new Date(1).toISOString(), room: 'all' }], o), []);
    assert.equal(C.levelKey('low'), 'low'); assert.equal(C.levelKey('mid'), 'notLow'); assert.equal(C.levelKey('high'), 'notLow');
});

test('a recipe carries no nutrition numbers and no health or medical words, on the phone and on the server alike', async () => {
    const P = await ts('supabase/functions/lowi-ai/photorecipe.ts');
    assert.equal(String(P.BANNED), String(C.BANNED), 'one filter, two places');
    const raw = { title: 'Salmon bowl', ingredients: [{ name: 'Salmon fillet', amount: '150 g' }, { name: 'Rice', amount: '30 g of carbs' }, { name: 'Insulin booster', amount: '1' }, { name: 'Olive oil', amount: '1 tbsp' }],
        steps: ['Fry the salmon for 3 minutes per side.', 'This keeps your blood sugar flat.', 'About 520 kcal per bowl.', 'Slice the avocado.', 'Helps you lose weight.', 'Serve in a bowl.'] };
    const srv = P.cleanRecipe(raw, 'x');
    assert.deepEqual(srv.ing, [{ n: 'Salmon fillet', q: '150 g' }, { n: 'Rice', q: '' }, { n: 'Olive oil', q: '1 tbsp' }]);
    assert.deepEqual(srv.steps, ['Fry the salmon for 3 minutes per side.', 'Slice the avocado.', 'Serve in a bowl.']);
    assert.deepEqual(C.recipe({ title: srv.title, ing: srv.ing.concat([{ n: 'Zucker', q: '5 g Zucker' }]), steps: srv.steps.concat(['Gut für den Blutzucker.', 'Buena para la glucosa.']) }, 'x').steps, srv.steps);
    for (const s of ['12 g protein', '300 kcal', 'senkt den Blutzucker', 'diabetes friendly', 'ask your doctor', 'azúcar en sangre', '20 g Kohlenhydrate', 'cures colds']) assert.ok(C.BANNED.test(s), s);
    for (const s of ['150 g', '2 tbsp olive oil', 'Fry until golden.', '1 Prise Salz', 'Butter in der Pfanne schmelzen.', 'Corta el pepino.']) assert.ok(!C.BANNED.test(s), s);
    assert.equal(P.cleanRecipe({ title: 'x', ingredients: [{ name: 'A' }], steps: ['One.', 'Two.'] }, 'x'), null, 'one ingredient is not a recipe');
    assert.equal(P.cleanRecipe({ title: 'x', ingredients: [], steps: [] }, 'x'), null, 'not food');
    assert.match(P.prompt('Salmon bowl', [{ name: 'Salmon', portion: '150 g' }], 'German'), /no calories.*no nutrition numbers of any kind\. Nothing about health, blood sugar, insulin, weight, diets or medicine/);
    assert.match(P.prompt('Salmon bowl', [], 'German'), /3 to 6 short steps/);
});
test('the recipe is written from the picture and the recognised foods only: never the person, never their words', async () => {
    const P = await ts('supabase/functions/lowi-ai/photorecipe.ts'), f = R('supabase/functions/lowi-ai/index.ts');
    const body = K.mealBody(src(A, 'q'), 'Salmon bowl', 'low', 'my secret caption');
    assert.deepEqual(P.mealOf(body), { src: src(A, 'q'), lvl: 'low', name: 'Salmon bowl' });
    assert.equal(P.mealOf('\u{1F4F7} ' + src(A, 'q')), null, 'a plain photo is not a meal post');
    assert.equal(P.mealOf('\u{1F37D} https://evil.example/x/meal-abcd.jpg#l=low&n=X'), null, 'only pictures in this app\'s own storage are fetched');
    assert.deepEqual(P.foodsOf({ items: [{ name: 'Salmon', portion: '150 g', kcal: 300 }, { nope: 1 }] }), [{ name: 'Salmon', portion: '150 g' }]);
    const at = f.indexOf('if (action === "photorecipe")'), blk = f.slice(at, f.indexOf('\n  try {\n', at));
    assert.ok(blk.length > 500);
    assert.match(blk, /recipePrompt\(ml\.name, foodsOf\(row\.meal\), LANG\[lang\]\)/);
    assert.doesNotMatch(blk, /row\.who|caption|profiles\?/);
    assert.match(blk, /row && row\.room === "all" \? mealOf\(row\.body\) : null/);
    assert.match(blk, /community_kicks\?select=user_id&user_id=eq\./, 'a removed person\'s post gives no recipe');
    assert.ok(blk.indexOf('meal_recipes?select=recipe') < blk.indexOf('await take('), 'a recipe already written costs nobody a unit');
    assert.match(blk, /meal_recipes\?on_conflict=message_id,lang/); assert.match(blk, /lvl: ml\.lvl/, 'the label is the one the photo already got');
    assert.match(f, /LIMITS\.photorecipe = 10;/);
    assert.match(f, /const uid = await userId\(req\);\n\s+if \(!uid && action !== "translate"\) return out\(req, 401, \{ error: "sign_in" \}\);/, 'signed-in people only');
});
test('no written recipe to be had: the foods the photo check recognised are the ingredients, no steps are invented', () => {
    const card = { id: 'm1', name: 'Salmon bowl', by: 'Lena', items: [{ n: 'Salmon', q: '150 g' }, { n: 'Avocado', q: '' }] };
    const r = C.fromFoods(card); assert.deepEqual(r.steps, []); assert.equal(r.foodsOnly, true); assert.equal(r.ing.length, 2);
    assert.equal(C.fromFoods({ id: 'm2', name: 'Toast', items: [] }), null);
    assert.equal(C.recipe({ title: 'x', ing: [], steps: ['a'] }, 'x'), null);
});
test('from the recipe: the shopping list gets names with rough amounts, the recipe book gets the same id the feed uses', () => {
    const card = { id: 'm1', name: 'Salmon bowl', by: 'Lena' }, rec = { title: 'Salmon bowl', ing: [{ n: 'Salmon', q: '150 g' }, { n: 'salmon', q: '1' }, { n: 'Avocado', q: '' }], steps: ['Fry.', 'Serve.'] };
    assert.deepEqual(C.listItems(rec.ing), [{ n: 'Salmon', q: '150 g' }, { n: 'Avocado', q: '' }]);
    const e = C.bookEntry(card, rec); assert.equal(e.id, 'post:m1'); assert.equal(e.n, 'Salmon bowl'); assert.equal(e.sub, 'Lena'); assert.deepEqual(e.steps, ['Fry.', 'Serve.']);
    const js = R('follow-meals.js');
    assert.match(js, /S\.addIngredients\(C\.listItems\(items\), title \|\| ''\)/); assert.match(js, /B\.add\(C\.bookEntry\(card, rec\)\)/);
    assert.match(R('recipe-book.js'), /window\.LowiBook = \{list, has, toggle, button, entry, open, add\};/);
});

test('a shared weekly shop is names and rough amounts only, and only leaves the phone with the switch on', () => {
    assert.deepEqual(C.shopItems([{ name: 'Oats', qty: 2, price: 1.99, store: 'Shop', barcode: '400' }, 'Blueberries', { n: 'Eggs', q: '10' }, { n: 'oats' }, null, 7, { n: '' }]),
        [{ n: 'Oats', q: '2' }, { n: 'Blueberries', q: '' }, { n: 'Eggs', q: '10' }]);
    assert.equal(C.shopItems(Array.from({ length: 200 }, (_, i) => 'Thing ' + i)).length, C.MAX_SHOP);
    assert.deepEqual(C.shopItems(null), []);
    const s = C.shop({ user_id: A, name: 'Lena', items: [{ n: 'Salmon', q: '2' }, { n: '' }], shop_at: '2026-12-17T10:00:00Z' });
    assert.equal(s.by, 'Lena'); assert.deepEqual(s.items, [{ n: 'Salmon', q: '2' }]); assert.equal(C.shop({ user_id: A, items: [] }), null);
    const js = R('follow-meals.js');
    assert.match(js, /D\.addEventListener\('lowi:kitchen-proof', e => \{\n\s+const items = C\.shopItems\(e && e\.detail && e\.detail\.items\); if \(!items\.length\) return;\n\s+load\(\)\.then\(ok => \{ if \(ok && mine && mine\.allow && mine\.share\) rpc\('meal_follow_shop_set', \{ p_items: items \}\)/);
    assert.doesNotMatch(js, /LowiKitchenProof|kitchen-core|kitchen\.js/, 'it does not depend on the kitchen module');
});

test('the server relation: own rows only, the two switches through functions, shop off by default', () => {
    const q = R('supabase/tx/follow_meals_20261219.sql');
    assert.match(q, /create policy "meal follows read own" on public\.meal_follows for select to authenticated using \(follower = \(select auth\.uid\(\)\)\);/);
    assert.match(q, /create policy "meal follows insert own" on public\.meal_follows for insert to authenticated\n\s+with check \(follower = \(select auth\.uid\(\)\) and public\.meal_follow_ok\(follower, followee\)\);/);
    assert.match(q, /create policy "meal follows delete own" on public\.meal_follows for delete to authenticated using \(follower = \(select auth\.uid\(\)\)\);/);
    assert.doesNotMatch(q, /grant [^;]*update[^;]* on public\.meal_follows/);
    assert.match(q, /allow boolean not null default true,\n\s+share_shop boolean not null default false,/);
    assert.match(q, /grant select on public\.meal_follow_prefs to authenticated;/); assert.doesNotMatch(q, /grant [^;]*(insert|update|delete)[^;]* on public\.meal_follow_prefs/);
    for (const t of ['meal_follows', 'meal_follow_prefs', 'meal_follow_bans', 'meal_recipes', 'n1_follow_done', 'n1_follow_log']) { assert.match(q, new RegExp('alter table public\\.' + t + ' enable row level security;'), t); assert.match(q, new RegExp('revoke all on public\\.' + t + ' from public, anon, authenticated;'), t); }
    assert.doesNotMatch(q, /grant [^;]* on public\.n1_follow_(done|log)/, 'the push books are the server\'s own');
    assert.match(q, /if exists \(select 1 from public\.meal_follow_prefs f where f\.user_id = b and not f\.allow\) then return false; end if;/);
    assert.match(q, /if exists \(select 1 from public\.meal_follow_bans x where x\.user_id = b and x\.banned = a\) then return false; end if;/);
    assert.match(q, /community_kicks k where k\.user_id = \$1 or k\.user_id = \$2/, 'removed people neither follow nor are followed');
    assert.match(q, /if exists \(select 1 from public\.meal_follow_prefs f where f\.user_id = me and not f\.allow\) then\n\s+delete from public\.meal_follows m where m\.followee = me;/, 'turning following off ends every follow');
    assert.match(q, /update public\.meal_follow_prefs set shop = null, shop_at = null where user_id = me and not share_shop and shop is not null;/, 'turning the shop off forgets it');
    assert.match(q, /if not exists \(select 1 from public\.meal_follow_prefs f where f\.user_id = me and f\.share_shop and f\.allow\) then return false; end if;/);
    assert.match(q, /join public\.meal_follow_prefs f on f\.user_id = m\.followee and f\.allow and f\.share_shop and f\.shop is not null[\s\S]{0,120}where m\.follower = \(select auth\.uid\(\)\)/, 'a shop is read only by followers of someone who shares');
    const fns = q.match(/create or replace function public\.\w+\([^)]*\)/g) || []; assert.ok(fns.length >= 9);
    assert.equal((q.match(/security definer set search_path = ''/g) || []).length, fns.length, 'every function pins its search path');
    for (const f of ['meal_follow_ok(uuid, uuid)', 'meal_follow_me()', 'meal_follow_state(uuid)', 'meal_follow_prefs_set(boolean, boolean)', 'meal_follow_shop_set(jsonb)', 'meal_follow_shops()', 'meal_follow_ban(uuid, boolean)']) assert.ok(q.includes('revoke all on function public.' + f + ' from public, anon;'), f);
    assert.doesNotMatch(q.replace(/^\s*--.*$/gm, ''), /health|weight|cycle|glucose/i, 'no health data here');
    assert.doesNotMatch(q, /drop table|truncate|delete from public\.(messages|profiles)/i);
    assert.ok(fs.existsSync(path.join(ROOT, 'supabase/tx/follow_meals_check_20261219.sql')));
});
test('a deleted post takes its recipes along, and a recipe is readable only while its post is', () => {
    const q = R('supabase/tx/follow_meals_20261219.sql');
    assert.match(q, /create trigger meal_recipes_drop after delete on public\.messages for each row execute function public\.meal_recipes_drop\(\);/);
    assert.match(q, /create policy "meal recipes read while the post is readable" on public\.meal_recipes for select to authenticated\n\s+using \(exists \(select 1 from public\.messages m where m\.id = message_id\)\);/);
    assert.doesNotMatch(q, /grant [^;]*(insert|update|delete)[^;]* on public\.meal_recipes/);
});

test('the push: one per followed person and three in all in 24 hours, never at night, never the companion\'s voice', async () => {
    const F = await ts('supabase/functions/n1-push/follow.ts');
    assert.equal(F.FOLLOW_PAIR, 1); assert.equal(F.FOLLOW_CAP, 3);
    const now = Date.UTC(2026, 11, 19, 12, 0), h = 36e5;
    assert.ok(F.followAllowed([], A, now));
    assert.ok(!F.followAllowed([{ from_uid: A, at: now - 5 * h }], A, now), 'already one from this person today');
    assert.ok(F.followAllowed([{ from_uid: A, at: now - 25 * h }], A, now), 'yesterday does not count');
    assert.ok(F.followAllowed([{ from_uid: B, at: now - h }, { from_uid: 'c', at: now - 2 * h }], A, now));
    assert.ok(!F.followAllowed([{ from_uid: B, at: now - h }, { from_uid: 'c', at: now - 2 * h }, { from_uid: 'd', at: now - 3 * h }], A, now), 'three in all');
    const r = { endpoint: 'e', p256dh: 'p', auth: 'a', enabled: true, tz: 'UTC', lang: 'de' };
    assert.ok(F.followOpen(r, now));
    assert.ok(!F.followOpen(r, Date.UTC(2026, 11, 19, 23, 30)), 'quiet hours 22 to 7'); assert.ok(!F.followOpen(r, Date.UTC(2026, 11, 19, 6, 30)));
    assert.ok(!F.followOpen(Object.assign({}, r, { qs: 20, qe: 9 }), Date.UTC(2026, 11, 19, 20, 30)), 'the person\'s own quiet hours');
    assert.ok(!F.followOpen(Object.assign({}, r, { enabled: false }), now)); assert.ok(!F.followOpen(Object.assign({}, r, { pillars: { c: false } }), now), 'the people pillar is off');
    assert.ok(!F.followOpen(Object.assign({}, r, { seen: now - 30000 }), now), 'the app is open');
    const n = F.followNudge(r, 'Lena <script>');
    assert.equal(n.title, 'LOWiSPIKE'); assert.equal(n.body, 'Lena script hat etwas gekocht: sieh dir das Rezept an'); assert.equal(n.q, 'follow');
    assert.equal(F.followNudge(Object.assign({}, r, { lang: 'en' }), 'Lena').body, 'Lena cooked something: see the recipe');
    assert.equal(F.followNudge(Object.assign({}, r, { lang: 'es' }), 'Lena').body, 'Lena cocinó algo: mira la receta');
    for (const l of Object.keys(F.FW)) assert.doesNotMatch(F.FW[l], /!|miss|streak|don.t|vergiss|olvides/i);
    assert.ok(F.isMealBody(K.mealBody(src(A, 'p'), 'Salmon bowl', 'low', 'hi'))); assert.ok(!F.isMealBody('\u{1F4F7} ' + src(A, 'p'))); assert.ok(!F.isMealBody('hello'));
});
test('the push function: a bounded block, once per post, its own book, never the companion\'s budget', () => {
    const f = R('supabase/functions/n1-push/index.ts'), q = R('supabase/tx/follow_meals_20261219.sql');
    assert.match(f, /if \(b\.a === "follow"\) return await follow\(b\);/);
    const blk = f.slice(f.indexOf('async function follow('), f.indexOf('async function announce('));
    assert.ok(blk.length > 800);
    assert.match(blk, /msg\.room !== "all" \|\| !isMealBody\(msg\.body\)/); assert.match(blk, /FOLLOW_FRESH_MIN \* 6e4/);
    assert.ok(blk.indexOf('n1_follow_done') < blk.indexOf('meal_follows?select=follower'), 'claimed before anyone is told');
    assert.match(blk, /catch \(_e\) \{ return J\(\{ ok: true, sent: 0, why: "done" \}\); \}/);
    assert.match(blk, /if \(!followAllowed\(mine, from, now\)\) \{ skipped\+\+; continue; \}/); assert.match(blk, /if \(!followOpen\(r, now\)\) continue;/);
    assert.match(blk, /await push\(r, \{ t: n\.title, b: n\.body, q: n\.q, tag: "lowi-follow" \}/); assert.doesNotMatch(blk, /await send\(/, 'send() would count against the reminder budget');
    assert.match(blk, /sp\.test && !rp\.test/); assert.match(blk, /!sp \|\| sp\.bot/);
    assert.match(q, /create trigger n1_follow_meal_push after insert on public\.messages for each row execute function public\.n1_follow_meal_push\(\);/);
    assert.match(q, /if new\.room is distinct from 'all' or left\(coalesce\(new\.body, ''\), 2\) <> \(U&'\\\+01F37D' \|\| ' '\) then return null; end if;/);
    assert.match(q, /exception when others then null;/, 'a failed push never blocks the post');
    assert.match(f, /const AUTO_OFF = true;/, 'the automatic nudges stay off: this one is person to person, asked for by following');
});

test('the app: loaded once, before cave-gifts, cached by the service worker, chat files untouched', () => {
    const idx = R('index.html'), sw = R('sw.js'), build = /cave-gifts\.js\?v=([0-9-]+)/.exec(idx)[1];
    const line = '<link rel="stylesheet" href="follow-meals.css?v=' + build + '"><script src="follow-meals-core.js?v=' + build + '"></script><script src="follow-meals.js?v=' + build + '"></script>\n';
    assert.ok(idx.includes(line)); assert.equal(idx.split('follow-meals.js').length, 2);
    assert.ok(idx.indexOf(line) < idx.indexOf('<script src="cave-gifts.js'), 'before cave-gifts'); assert.ok(idx.indexOf(line) > idx.indexOf('community-chat-core.js'), 'after the chat rules it reads');
    assert.ok(sw.includes('STATIC.push("follow-meals-core.js", "follow-meals.js", "follow-meals.css");'));
    const js = R('follow-meals.js');
    assert.match(js, /if \(!D \|\| !C \|\| W\.LowiFollow\) return;/, 'idempotent');
    assert.match(js, /if \(start\.done\) return; start\.done = true;/);
    assert.doesNotMatch(js.replace(/\/\*[\s\S]*?\*\//g, ''), /lowispike\.v2|health|cycle|weight/i, 'no health state is read or sent');
    assert.doesNotMatch(js, /XP|awardXp|ledger/i, 'no XP here');
    assert.doesNotMatch(js + R('follow-meals-core.js'), /claude|gemini|gpt/i, 'no model names');
});
test('the app: Follow never shows for yourself, a blocked, removed or bot account, and blocking ends the follow both ways', () => {
    const js = R('follow-meals.js');
    assert.match(js, /const followable = uid => C\.isUid\(uid\) && uid !== me\(\) && !hidden\(uid\);/);
    assert.match(js, /Cm\(\)\.blocked\(uid\)\) return true;/); assert.match(js, /A\.isRemoved && A\.isRemoved\(uid\)\) \|\| \(A\.isHidden && A\.isHidden\(uid\)\)/); assert.match(js, /B\.isBotAuthor\(uid\)\) return true;/);
    assert.match(js, /closest\('\[data-chat="block"\],\[data-chat="unblock"\]'\)/); assert.match(js, /rpc\('meal_follow_ban', \{ target: uid, p_on: on \}\)/);
    assert.match(js, /if \(a\.error && on && C\.denied\(a\.error\)\) \{ C\.set\(st, uid, name, false, true, scope\); write\(\); sync\(\); toast\(tr\('off', \{ n \}\)\); return false; \}/, 'the server\'s no takes the follow back');
    assert.match(js, /if \(server !== 'yes' \|\| !mine\) return '';/, 'the switches only show when the server knows them');
});
test('the app: the Following view is a filter in Feed, not a fifth word in the Community row; the push opens it', () => {
    const js = R('follow-meals.js');
    assert.match(js, /D\.querySelectorAll\('\.rm-feed \.fy-ptabs'\)\.forEach\(decorateTabs\);/);
    assert.doesNotMatch(js, /rm-tab|data-rm=/, 'the Community row itself is left alone');
    assert.match(js, /searchParams\.get\('n1go'\) === 'follow'/); assert.match(js, /if \(d\.n1go === 'follow'\) fromPush\(\);/);
    assert.match(js, /\.eq\('room', 'all'\)\.in\('user_id', ids\.slice\(0, 150\)\)\.like\('body', '\\u\{1F37D\} %'\)\.order\('created_at', \{ ascending: false \}\)\.limit\(60\)/);
    assert.match(js, /if \(rec\.gone\) \{ cards\.delete\(card\.id\);[^\n]*dropCard\(card\.id\); return; \}/, 'a deleted post leaves the page');
    const css = R('follow-meals.css');
    assert.match(css, /> \.fm-chips\{order:3!important;position:relative;z-index:4!important;pointer-events:none;/, 'the chips sit above the heart row (or a tap lands on it) and leave the heart reachable');
    assert.match(css, /\.fm-chip\{pointer-events:auto;/);
    assert.match(css, /@media \(prefers-reduced-motion:reduce\)\{\.fm-spin\{animation:none/);
    assert.match(css, /\.fm-switch\{flex:none;width:52px;height:32px/); assert.match(css, /\.fm-switch::before\{content:"";position:absolute;inset:-7px -4px\}/, 'a 44 px touch target');
});
test('docs: the decision, the screens, the contracts and the tests are written down', () => {
    assert.match(R('DECISIONS.md'), /## 19 Dec 2026[^\n]*follow what they cook/i);
    assert.match(R('SCREEN_MAP.md'), /follow-meals\.js/); assert.match(R('DATA_CONTRACTS.md'), /meal_follows/); assert.match(R('DATA_CONTRACTS.md'), /lowi:kitchen-proof/);
    assert.match(R('ARCHITECTURE.md'), /follow-meals-core\.js/); assert.match(R('TESTING.md'), /follow-meals-20261219\.test\.cjs/);
});
