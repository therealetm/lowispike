/* 20 Dec 2026, meal ideas from others (n1-push idea.ts + index.ts ideas(), supabase/tx/idea_push_20261220.sql, lis-push.js, sw.js).
   The owner, 20 Dec 2026: "I want someone to enter my app and within a month get healthier ... Fyp sends you notifications of what someone
   shared to give you ideas." These tests pin: at most one idea a day, never at night, followed / tree people first, then LOWiSCORE 80 %+,
   never your own or a blocked person's meal, the same percent as the app, the companion's voice in EN/DE/ES, the shared one-a-day
   reminder budget, the switch, and a tap that opens the meal page. */
'use strict';
const test = require('node:test'), assert = require('node:assert/strict');
const fs = require('fs'), path = require('path'), { pathToFileURL } = require('url');
const ROOT = path.join(__dirname, '..'), R = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const ts = f => import(pathToFileURL(path.join(ROOT, f)).href);
const K = require('../community-chat-core.js'), A = require('../lowi-ampel.js'), MDC = require('../meal-detail-core.js'), FC = require('../follow-meals-core.js');
const ME = '00000001-0000-4000-8000-000000000001', P1 = '00000064-0000-4000-8000-000000000100', P2 = '00000065-0000-4000-8000-000000000101', P3 = '00000066-0000-4000-8000-000000000102';
const src = (uid, n) => 'https://vnfwmifmsfecascwaody.supabase.co/storage/v1/object/public/media/' + uid + '/meal-t' + n + 'xyz.jpg';
/* Sun 20 Dec 2026, Berlin (UTC+1) */
const at = (hh, mm = 0, d = 20) => Date.parse(`2026-12-${d}T${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}:00+01:00`);
const row = o => Object.assign({ endpoint: 'https://web.push.apple.com/abc', p256dh: 'x', auth: 'y', lang: 'en', tz: 'Europe/Berlin', qs: 22, qe: 7, freq: 'normal', enabled: true, uid: ME, cn: 'Pip' }, o);
const post = (id, uid, who, name, lvl, t, meal) => ({ id, user_id: uid, who, body: K.mealBody(src(uid, id), name, lvl, ''), created_at: new Date(t).toISOString(), meal: meal || null });

test('the LOWiSCORE in the push is exactly the percent the app shows (lowi-ampel.js pct on meal-detail-core.js clean)', async () => {
    const I = await ts('supabase/functions/n1-push/idea.ts');
    let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, pick = a => a[Math.floor(rnd() * a.length)];
    const names = ['Lentil bowl', 'white rice', 'Brot', 'salmon', 'pasta', 'Salat', 'cola', 'avocado toast', 'Kartoffel', 'broccoli', ''];
    for (let i = 0; i < 3000; i++) {
        const md = rnd() < 0.1 ? null : {
            name: rnd() < 0.5 ? 'x' : '', lvl: pick(['low', 'mid', 'high', '', 'medium']), drink: rnd() < 0.05, verdict: pick(['JA', 'SELTEN', 'NEIN', '', undefined]),
            items: rnd() < 0.2 ? [] : Array.from({ length: Math.floor(rnd() * 10) }, () => ({ name: pick(names), portion: rnd() < 0.5 ? '1 cup' : '', v: pick(['JA', 'SELTEN', 'NEIN', undefined]) })),
            total: rnd() < 0.2 ? undefined : { kcal: rnd() * 900, carbs: rnd() * 120, fiber: rnd() * 20, sugar: rnd() * 60, protein: rnd() * 50, fat: rnd() * 40 }
        };
        const lvl = pick(['low', 'mid', 'high', '', 'medium']);
        assert.equal(I.scorePct(md, lvl), A.raw(MDC.clean(md), lvl), JSON.stringify([md, lvl])); /* raw since 1 Jan 2027: a snack has no percent; the push goes by the mark on the post */
    }
    assert.equal(I.scorePct({ snack: true, lvl: 'low' }, 'low'), null, 'a snack is never sent round as a meal idea');
    /* the band decides "80 % or more": a low label is always 80 to 100, a mid one never reaches 80 */
    assert.ok(I.scorePct(null, 'low') >= 80 && I.scorePct(null, 'mid') < 80);
    assert.equal(I.pctText(92), '92\u202f%'); assert.equal(I.pctText(92), A.text(92));
});

test('a meal post is read the way the chat reads it: the dish name, the label, only the poster\'s own photo', async () => {
    const I = await ts('supabase/functions/n1-push/idea.ts');
    for (const n of ['Lentil bowl', 'Linsen-Bowl mit Spinat & Feta', 'Ñoquis (caseros)', "Mum's soup!"]) {
        const b = K.mealBody(src(P1, 'a1'), n, 'mid', 'caption here');
        assert.deepEqual(I.mealOf(b, P1), { lvl: K.meal(b).lvl, name: K.meal(b).name });
    }
    assert.equal(I.mealOf(K.mealBody(src(P1, 'a1'), 'Soup', 'low', ''), P2), null, 'someone else\'s photo link');
    assert.equal(I.mealOf('\u{1F4F7} ' + src(P1, 'a1'), P1), null); assert.equal(I.mealOf('hello', P1), null);
    const now = at(12);
    assert.ok(I.cand(post('m1abc', P1, 'Lena', 'Soup', 'low', now - 36e5), now));
    assert.equal(I.cand(post('m1abc', P1, 'Lena', 'Soup', 'low', now - 25 * 36e5), now), null, 'older than a day');
    assert.equal(I.cand(post('m1abc', P1, 'Lena', 'Pizza', 'high', now - 36e5), now), null, 'under 50 %: never an idea');
    assert.equal(I.cand(post('bad id!', P1, 'Lena', 'Soup', 'low', now - 36e5), now), null);
});

test('when: only with the switch on, around a meal, never 21:00 to 08:00, never in the person\'s quiet hours, not while the app is open', async () => {
    const I = await ts('supabase/functions/n1-push/idea.ts');
    assert.ok(I.ideaOpen(row(), at(12)));
    assert.ok(I.ideaOpen(row(), at(18, 30)));
    assert.ok(!I.ideaOpen(row(), at(10)), 'not around a meal');
    assert.ok(!I.ideaOpen(row(), at(15)));
    for (const h of [21, 22, 23, 0, 3, 6, 7]) assert.ok(!I.ideaOpen(row(), at(h, 30)), 'night ' + h);
    assert.deepEqual([I.IDEA_NIGHT_FROM, I.IDEA_NIGHT_TO], [21, 8]);
    for (const [a, b] of I.IDEA_WINDOWS) assert.ok(a >= 8 && b <= 21, 'every window is in the day');
    assert.ok(!I.ideaOpen(row({ qs: 18, qe: 9 }), at(18, 30)), 'the person\'s own quiet hours');
    assert.ok(!I.ideaOpen(row({ tz: 'America/New_York' }), at(12)), 'their local time (06:00 in New York)');
    assert.ok(!I.ideaOpen(row({ seen: at(12) - 60000 }), at(12)), 'the app is open');
    assert.ok(!I.ideaOpen(row({ enabled: false }), at(12)));
    assert.ok(!I.ideaOpen(row({ pillars: { a: true, c: true, d: true, i: false } }), at(12)), 'switch off');
    assert.ok(I.ideaOpen(row({ pillars: { a: true, b: true, c: true, d: true, n: true } }), at(12)), 'saved before the switch existed: on');
    assert.ok(I.ideaOpen(row({ pillars: null }), at(12)), 'allowed notifications before any switch: on');
});

test('one a day, and it IS the day\'s one reminder: no idea after a reminder, no reminder after an idea', async () => {
    const I = await ts('supabase/functions/n1-push/idea.ts'), L = await ts('supabase/functions/n1-push/logic.ts'), P = await ts('supabase/functions/n1-push/pillars.ts');
    const day = '2026-12-20';
    assert.ok(!I.ideaOpen(row({ sent_day: day, sent_ids: ['i'] }), at(18)), 'already one today');
    assert.ok(I.ideaOpen(row({ sent_day: '2026-12-19', sent_ids: ['i'] }), at(18)), 'yesterday\'s does not count');
    for (const id of ['d', 'a', 'b', 'close', 'fastDone']) assert.ok(!I.ideaOpen(row({ sent_day: day, sent_ids: [id] }), at(18)), 'after reminder ' + id);
    for (const id of ['e1x2', 'nb-20261220-n', 'race-1234abcd']) assert.ok(I.ideaOpen(row({ sent_day: day, sent_ids: [id] }), at(18)), 'people and Nibblo are not reminders: ' + id);
    /* the other way round: with "i" sent today, the companion (D) and the fast end stay quiet */
    const away = row({ seen: at(9, 0, 17), pillars: { a: true, b: true, c: true, d: true } });
    assert.ok(P.decidePillar(away, at(15)), 'D would speak');
    assert.equal(P.decidePillar(Object.assign({}, away, { sent_day: day, sent_ids: ['i'] }), at(15)), null, 'not after an idea');
    const fast = row({ fast_last: at(1), fast_h: 12, total: 6 });
    assert.equal(L.decide(fast, at(13, 30)).id, 'fastDone');
    assert.equal(L.decide(Object.assign({}, fast, { sent_day: day, sent_ids: ['i'] }), at(13, 30)), null);
    const n = I.ideaNudge(row(), { id: 'm1abc', from: P1, who: 'Lena', name: 'Soup', pct: 90, at: at(11) }, day);
    assert.deepEqual(L.after(row(), n, at(12)).sent_ids, ['i'], 'recorded as today\'s push on that phone');
    assert.equal(n.ttl, 7200, 'an idea older than two hours is not shown any more');
});

test('which meal: followed or tree people first, then 80 % and more; never your own, a blocked person\'s, one you already got, or under 50 %', async () => {
    const I = await ts('supabase/functions/n1-push/idea.ts');
    const c = (id, from, pct, t) => ({ id, from, who: 'x', name: 'n', pct, at: at(t) });
    const list = [c('own', ME, 99, 11.9), c('s95', P3, 95, 11.8), c('f60', P1, 60, 11), c('f85', P1, 85, 10), c('s70', P3, 70, 11.95), c('b99', P2, 99, 11.99)];
    assert.equal(I.pickIdea(list, ME, { close: new Set([P1]), blocked: new Set([P2]) }).id, 'f85', 'close and 80 %+ first');
    assert.equal(I.pickIdea(list.filter(x => x.id !== 'f85'), ME, { close: new Set([P1]), blocked: new Set([P2]) }).id, 'f60', 'then close and 50 %+');
    assert.equal(I.pickIdea(list, ME, { blocked: new Set([P2]) }).id, 's95', 'then anyone\'s 80 %+');
    assert.equal(I.pickIdea(list, ME, {}).id, 'b99', 'newest first among equals');
    assert.equal(I.pickIdea(list, ME, { blocked: new Set([P2]), had: new Set(['s95', 'f85']) }), null, 'a stranger\'s 70 % is never an idea; nothing else left');
    assert.equal(I.pickIdea([c('own', ME, 99, 12)], ME, {}), null, 'never your own');
    assert.equal(I.pickIdea([Object.assign(c('t', P1, 95, 12), { test: true })], ME, {}), null, 'test accounts only reach test accounts');
    assert.ok(I.pickIdea([Object.assign(c('t', P1, 95, 12), { test: true })], ME, { test: true }));
});

test('the words: the companion\'s name, who made what and its LOWiSCORE, one question; EN/DE/ES, no "!", no guilt; a tap opens that meal', async () => {
    const I = await ts('supabase/functions/n1-push/idea.ts');
    const cd = { id: 'm0f3a9c2e-1b7d-4c55-9a10-2b3c4d5e6f70', from: P1, who: 'Lena', name: 'Lentil bowl', pct: 92, at: at(11) };
    const days = ['2026-12-20', '2026-12-21', '2026-12-22', '2026-12-23'];
    const en = days.map(d => I.ideaNudge(row(), cd, d));
    assert.ok(en.some(n => n.body === 'Lena made a 92\u202f% lentil bowl. Want the idea?'), en.map(n => n.body).join(' | '));
    assert.ok(en.every(n => n.title === 'Pip' && n.q === 'meal:' + cd.id && n.id === 'i'));
    assert.match(I.ideaNudge(row(), Object.assign({}, cd, { pct: 86 }), days[0]).body, /an 86\u202f% lentil bowl/);
    assert.match(I.ideaNudge(row({ lang: 'de' }), cd, days[0]).body, /Lena .*Lentil bowl, 92\u202f%\. (Lust|Magst)/);
    assert.match(I.ideaNudge(row({ lang: 'es' }), cd, days[0]).body, /^Lena .*Lentil bowl, 92\u202f%\. ¿/);
    assert.equal(I.ideaNudge(row({ cn: null, lang: 'de' }), cd, days[0]).title, 'Dein Begleiter');
    assert.match(I.ideaNudge(row(), Object.assign({}, cd, { who: '' }), days[0]).body, /^Someone /);
    assert.doesNotMatch(I.ideaNudge(row(), Object.assign({}, cd, { who: 'A<script>' }), days[0]).body, /[<>]/);
    for (const l of Object.keys(I.IW)) for (const s of I.IW[l]) { assert.doesNotMatch(s, /!|must|should|miss|streak|forgot|vergiss|olvides|diet|weight|Gewicht|peso/i, s); assert.ok(s.length < 70); }
    assert.ok(('meal:' + cd.id).length <= 80, 'fits the service worker');
});

test('the server: claimed once per person and day before sending, through send() (the shared budget), its own switch, cron runs it', () => {
    const f = R('supabase/functions/n1-push/index.ts');
    const blk = f.slice(f.indexOf('async function ideas('), f.indexOf('/* 19 Dec 2026, follow meals'));
    assert.ok(blk.length > 1500);
    assert.ok(blk.indexOf('n1_idea_log", { method: "POST"') > 0 && blk.indexOf('n1_idea_log", { method: "POST"') < blk.indexOf('await send(r, ideaNudge('), 'claimed before anyone is told');
    assert.match(blk, /catch \(_e\) \{ skipped\+\+; continue; \}/, 'a claim that exists means: nothing today');
    assert.match(blk, /if \(!r\.uid \|\| !UUID\.test\(r\.uid\) \|\| !ideaOpen\(r, now\)\) continue;/);
    assert.match(blk, /rpc\/n1_idea_posts/); assert.match(blk, /rpc\/n1_idea_ties/); assert.match(blk, /n1_follow_log\?select=to_uid,message_id/, 'a meal already sent as a follow push is not sent again');
    assert.match(blk, /if \(dry\) \{/);
    assert.match(f, /const IDEAS_ON = true;/);
    assert.match(f, /if \(!b\.dry && IDEAS_ON\) \{ try \{ await ideas\(false\); \}/);
    assert.ok(f.indexOf('await ideas(false)') < f.indexOf('if (AUTO_OFF && !b.dry) return'), 'AUTO_OFF does not stop the ideas');
    assert.match(f, /if \(b\.a === "ideas"\) \{\s*if \(!CRON \|\| req\.headers\.get\("x-n1-key"\) !== CRON\) return J\(\{ ok: false \}, 401\);\s*return J\(await ideas\(b\.dry !== false/, 'by hand: cron key, dry unless asked');
    assert.match(f, /o\.i = p\.i !== false && p\.i !== 0;/, 'the switch is stored');
    assert.doesNotMatch(blk, /SERVICE_ROLE|N1_VAPID/, 'no secret in the block');
});

test('the database: one row per person and day, members can neither read the book nor call the functions', () => {
    const q = R('supabase/tx/idea_push_20261220.sql');
    assert.match(q, /primary key \(to_uid, day\)/);
    assert.match(q, /alter table public\.n1_idea_log enable row level security;\s*revoke all on public\.n1_idea_log from public, anon, authenticated;/);
    assert.doesNotMatch(q, /create policy/i);
    assert.match(q, /revoke all on function public\.n1_idea_posts\(timestamptz\) from public, anon, authenticated;\s*grant execute on function public\.n1_idea_posts\(timestamptz\) to service_role;/);
    assert.match(q, /revoke all on function public\.n1_idea_ties\(uuid\[\], uuid\[\]\) from public, anon, authenticated;\s*grant execute on function public\.n1_idea_ties\(uuid\[\], uuid\[\]\) to service_role;/);
    assert.match(q, /m\.room = 'all'/); assert.match(q, /not coalesce\(p\.bot, false\)/); assert.match(q, /community_kicks/); assert.match(q, /f\.user_id = p\.id and not f\.allow/, 'following off: not an idea for others');
    assert.match(q, /community_blocks/); assert.match(q, /meal_follow_bans/); assert.match(q, /life_tree/); assert.match(q, /status = ''joined''/);
    assert.doesNotMatch(q, /net\.http_post|cron\.schedule|drop table|delete from public\.(?!n1_idea_log)/i, 'no new schedule, nothing else deleted');
    const chk = R('supabase/tx/idea_push_check_20261220.sql');
    assert.doesNotMatch(chk, /\b(insert|update|delete|drop|alter|create)\b/i, 'the check only reads');
});

test('the service worker: the meal id fits, and an idea spends the companion\'s own daily reminder on this phone', () => {
    const sw = R('sw.js');
    assert.match(sw, /q: typeof d\.q === "string" \? d\.q\.slice\(0, 80\) : ""/);
    assert.match(sw, /\.then\(\(\) => tag === "lowi-i" \? herbReminderSpend\(Date\.now\(\)\) : null\)\);/);
    const fn = sw.slice(sw.indexOf('function herbReminderSpend('), sw.indexOf('self.addEventListener("push"'));
    assert.match(fn, /store\.put\(day,"delivered"\)/); assert.match(fn, /reminderWindow\(now,config\.tz,null\)\.day/);
});

function app(o) {
    o = o || {};
    const js = R('lis-push.js'), store = Object.assign({}, o.store), timers = [], did = [];
    const W = { localStorage: { getItem: k => store[k] || null, setItem: (k, v) => { store[k] = v; } }, setTimeout: f => { timers.push(f); return 1; } };
    const cls = new Set(o.cls || []);
    const D = { documentElement: { lang: o.lang || 'en', classList: { contains: c => cls.has(c) } }, readyState: 'complete', addEventListener() { }, getElementById: () => null, querySelector: () => null };
    W.document = D; W.window = W;
    W.lowiOpen = t => did.push('tab:' + t); W.cmSeg = v => did.push('seg:' + v);
    W.LowiFollowCore = FC; W.LowiChatCore = K; W.LowiMealDetailCore = MDC;
    W.LowiMeal = { open: (p, op) => { did.push(['open', p, op]); return {}; } };
    W.LowiR2 = { toast: m => did.push('toast:' + m) };
    W.LowiCommunity = { face: () => '<i></i>', blocked: uid => uid === P2 };
    const rows = o.rows || [];
    W.LOWI_CLOUD_X = { state: () => ({ uid: ME }), client: async () => ({ from: () => ({ select: () => ({ eq: (k, v) => ({ limit: async () => ({ data: rows.filter(r => r.id === v), error: null }) }) }) }) }) };
    new Function('window', 'document', 'localStorage', 'setTimeout', js)(W, D, W.localStorage, W.setTimeout);
    const run = async () => { for (let i = 0; i < 20 && timers.length; i++) { timers.shift()(); await new Promise(r => setImmediate(r)); } await new Promise(r => setImmediate(r)); };
    return { W, did, run, store, cls };
}

test('the switch: "Meal ideas from others" first in Settings > Notifications, on by default, off for a phone that had For You off; EN/DE/ES', () => {
    const js = R('lis-push.js');
    for (const [l, t] of [['en', 'Meal ideas from others'], ['de', 'Essensideen von anderen'], ['es', 'Ideas de comida de otros']]) assert.ok(js.includes('i:"' + t + '"'), l);
    assert.equal((js.match(/\bi:"[^"]+", iSub:"[^"]+", gone:"[^"]+"/g) || []).length, 3);
    const a = app();
    assert.equal(a.W.LisPush.pillars().i, true, 'on by default');
    assert.equal(a.W.LisPush.extra().pillars.i, true, 'sent with the subscription');
    const h = a.W.LisPush.pillarHTML();
    assert.ok(h.indexOf('data-lisp="i"') > 0 && h.indexOf('data-lisp="i"') < h.indexOf('data-lisp="d"'), 'first');
    assert.doesNotMatch(h, /data-lisp="a"/, 'the old For You switch is replaced, not shown twice');
    assert.match(h, /data-lisp="i"[^>]*role="switch" aria-checked="true"><span class="lisp-t"><b>Meal ideas from others<\/b><span class="small muted">At most one a day/);
    a.W.LisPush.setPillar('i', false); assert.equal(a.W.LisPush.extra().pillars.i, false);
    assert.equal(a.W.LisPush.extra().pillars.a, true, 'For You is kept as it was');
    assert.equal(app({ store: { 'lowi.pushPillars': JSON.stringify({ a: false }) } }).W.LisPush.pillars().i, false, 'had For You off');
    assert.equal(app({ store: { 'lowi.pushPillars': JSON.stringify({ a: false, i: true }) } }).W.LisPush.pillars().i, true, 'chose it on again');
    assert.match(app({ lang: 'de' }).W.LisPush.pillarHTML(), /<b>Essensideen von anderen<\/b><span class="small muted">Höchstens eine am Tag/);
});

test('a tap opens that meal\'s page (LowiMeal) in the app, after the start gate; a gone or blocked meal says so and opens the feed', async () => {
    const id = 'm0f3a9c2e-1b7d-4c55-9a10-2b3c4d5e6f70';
    const r1 = { id, user_id: P1, who: 'Lena', body: K.mealBody(src(P1, 'q1'), 'Lentil bowl', 'low', 'so good'), created_at: new Date(at(12)).toISOString(), room: 'all', meal: { name: 'Lentil bowl', items: [{ name: 'lentils', v: 'JA' }] } };
    const a = app({ rows: [r1], cls: ['gate-up'] });
    assert.equal(a.W.LisPush.route('meal:' + id), true);
    await a.run(); assert.equal(a.did.length, 0, 'waits while the start gate is up');
    a.cls.delete('gate-up'); a.W.setTimeout(() => { }); await a.run();
    const op = a.did.find(x => Array.isArray(x) && x[0] === 'open');
    assert.ok(op, JSON.stringify(a.did));
    assert.equal(op[1].id, id); assert.equal(op[1].uid, P1); assert.equal(op[1].by, 'Lena'); assert.equal(op[1].title, 'Lentil bowl'); assert.equal(op[1].lvl, 'low');
    assert.equal(op[1].mine, false); assert.equal(op[1].source, 'idea'); assert.equal(op[1].src, src(P1, 'q1')); assert.ok(op[1].md && op[1].md.items);
    const g = app({ rows: [] }); g.W.LisPush.route('meal:mgone1234'); await g.run();
    assert.deepEqual(g.did.slice(0, 2), ["toast:That meal isn't there any more", 'tab:foryou']);
    const b = app({ rows: [Object.assign({}, r1, { user_id: P2, body: K.mealBody(src(P2, 'q2'), 'Soup', 'low', '') })] }); b.W.LisPush.route('meal:' + id); await b.run();
    assert.equal(b.did[0], "toast:That meal isn't there any more", 'blocked on this phone');
    assert.equal(app().W.LisPush.route('meal:"]evil'), false, 'only real message ids');
});

test('the docs carry the rule', () => {
    assert.match(R('DECISIONS.md'), /20 Dec 2026[^\n]*meal ideas from others/i);
    assert.match(R('DATA_CONTRACTS.md'), /n1_idea_log/);
});
