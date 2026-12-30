/* 30 Dec 2026. The owner: "we can send courses onto the For You page, our own courses ... Send a notification ... a course that was posted
   internally that lives on the For You page and only disappears not by swipe but by clicking done." course.js, n1-push course.ts,
   supabase/tx/courses_20261230.sql (its rules run on a real Postgres in tools/sqltest/courses.mjs). */
'use strict';
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), R = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const C = require('../course.js'), J = R('course.js'), H = R('index.html'), PUSH = R('supabase/functions/n1-push/course.ts'), IDX = R('supabase/functions/n1-push/index.ts'), SQL = R('supabase/tx/courses_20261230.sql');
const B = 'https://abc.supabase.co/storage/v1/object/public/media/00000000-0000-4000-8000-000000000001/course-abc12-', ID = '11111111-1111-4111-8111-111111111111';

test('only what a course may hold reaches the page', () => {
  const raw = [{id: ID, at: 5, t: {en: 'What I <b>eat', de: 'Was ich esse'}, items: [{v: B + '0.mp4', p: B + '0.jpg', c: {de: 'Eier'}, s: 40}, {v: 'https://evil.example/a.mp4'}, {v: 'javascript:alert(1)'}, {v: 'https://www.tiktok.com/@lena.kocht.example/video/7000000000000000001', p: 'https://evil.example/x.jpg', c: null}]}, {id: 'x', t: {en: 'no'}, items: []}, {id: ID, t: {}, items: [{v: B + '0.mp4'}]}, null];
  const a = C.clean(raw, 'de'); assert.strictEqual(a.length, 1); assert.strictEqual(a[0].t, 'Was ich esse'); assert.deepStrictEqual(a[0].items.map(i => [i.own, !!i.p, i.c, i.s]), [[true, true, 'Eier', 40], [false, false, '', 0]]);
  assert.strictEqual(C.clean(raw, 'es')[0].t, 'What I b eat', 'a missing language takes English, never markup'); assert.deepStrictEqual(C.clean('x', 'en'), []);
});
test('a pasted link: TikTok, Instagram and YouTube, without the tail', () => {
  assert.strictEqual(C.linkOf('Look! https://www.tiktok.com/@lena.kocht.example/video/7000000000000000001?is_from=x'), 'https://www.tiktok.com/@lena.kocht.example/video/7000000000000000001');
  assert.strictEqual(C.linkOf('https://m.youtube.com/watch?v=abcdefghijk&t=3'), 'https://www.youtube.com/watch?v=abcdefghijk'); assert.strictEqual(C.linkOf('https://example.org/x'), ''); assert.strictEqual(C.linkOf(''), '');
  assert.deepStrictEqual(C.lines('a\nb', 2), ['a', 'b']); assert.strictEqual(C.lines('a', 2), null, 'a translation with other lines is not used');
});
test('every word in three languages, and the tab is called what the app calls it', () => {
  for (const k in C.T) { assert.strictEqual(C.T[k].length, 3, k); for (const s of C.T[k]) assert.ok(s && !/[—–]/.test(s), k); }
  assert.match(C.T.put[1], /„Für dich“/); assert.match(C.T.put[2], /«Para ti»/); assert.deepStrictEqual(C.T.done, ['Done', 'Fertig', 'Hecho']);
});
test('it is part of For You: first until Done, then a row at the end; nothing pops up, nothing jumps', () => {
  assert.match(H, /\(window\.LowiCourse \? LowiCourse\.top\(\) : ""\) \/\*[^*]*\*\/ \+ list\.map\(slideHTML\)/); assert.match(H, /\(window\.LowiCourse \? LowiCourse\.end\(\) : ""\) \+ '<\/div><\/section><\/div>'/);
  assert.match(J, /function top\(\) \{ load\(\); css\(\); var s = st\(\), x = list\(\)\.filter\(function \(c\) \{ return !s\.done\[c\.id\]; \}\)\[0\]/); assert.match(J, /if \(!f \|\| \(!top && f\.scrollTop > 40\)\) return;/);
  assert.strictEqual((J.match(/\bdone\(id\)/g) || []).length, 2, 'its definition and the tap: only Done puts it away'); assert.ok(!/setInterval|\baward\b|autoplay/.test(J), 'no timer, no XP, no autoplay');
  assert.match(H, /<script src="video-recipes\.js\?v=[\d-]+"><\/script>\n<script src="course\.js\?v=[\d-]+"><\/script>/); assert.match(R('sw.js'), /"course\.js"/);
});
test('only the owner can make or delete one, and the server says so', () => {
  assert.match(J, /if \(!owner\(\) \|\| !R \|\| !R\.sheet \|\| MK\) return;/); assert.match(J, /box\.querySelector\('\.fcs-row'\) \|\| !owner\(\)\) return;/);
  assert.strictEqual((SQL.match(/not public\.is_app_owner\(\) then raise exception 'owner only'/g) || []).length, 2); assert.match(SQL, /revoke all on public\.courses, public\.course_told from public, anon, authenticated;/); assert.match(SQL, /grant execute on function public\.course_save\(jsonb\), public\.course_drop\(uuid\) to authenticated;/);
  const max = [...(SQL + J).matchAll(/\{\d+,(\d+)\}/g)].map(m => +m[1]); assert.ok(max.every(n => n <= 255), 'Postgres refuses more than 255 repeats');
});
test('the notification: once per phone, never at night, not while the app is open, with its own switch', async () => {
  assert.ok(IDX.indexOf('await courses()') < IDX.indexOf('if (AUTO_OFF && !b.dry) return')); assert.match(IDX, /course_told", \{ method: "POST"[^\n]*catch \(_e\) \{ continue; \}\n\s+try \{[^\n]*\n\s+const st = await push\(r, /, 'claimed first, then sent');
  assert.ok(!/await send\(/.test(IDX.slice(IDX.indexOf('async function courses('), IDX.indexOf('async function announce('))), 'send() would use up the day\'s one reminder');
  assert.match(IDX, /live=eq\.true&tell=eq\.true/); assert.match(PUSH, /if \(!ideaOn\(r\)\) return false;/);
  const M = await import(path.join(ROOT, 'supabase/functions/n1-push/course.ts')).catch(() => null); if (!M) return;   /* a Node that cannot read .ts: the source above is checked */
  const at = h => Date.UTC(2026, 11, 30, h), row = o => Object.assign({endpoint: 'e', enabled: true, tz: 'UTC', qs: 22, qe: 7, lang: 'de'}, o);
  assert.strictEqual(M.courseOpen(row(), at(12)), true); for (const [o, h, w] of [[{}, 23, 'night'], [{}, 7, 'early'], [{qs: 11, qe: 14}, 12, 'own quiet hours'], [{seen: at(12) - 6e4}, 12, 'app open'], [{enabled: false}, 12, 'off'], [{pillars: {i: false}}, 12, 'switch off']]) assert.strictEqual(M.courseOpen(row(o), at(h)), false, w);
  const n = M.courseNudge(row(), {id: ID, title: {en: 'What I eat', de: 'Was ich esse'}, items: [{}, {}, {}]}); assert.deepStrictEqual([n.title, n.body, n.q], ['Neuer Mini-Kurs', 'Was ich esse. 3 kurze Videos in „Für dich“.', 'course:' + ID]);
  assert.strictEqual(M.courseNudge(row(), {id: ID, title: {}, items: [{}]}), null);
});
test('a tapped notification opens the course, and the list of what can reach you names it', () => {
  const L = R('lis-push.js'); assert.match(L, /\^course:\(\[0-9a-f-\]\{36\}\)\$/); assert.match(L, /LowiCourse\.show\(cs\[1\]\)/); for (const w of ['our mini courses', 'unsere Mini-Kurse', 'nuestros minicursos']) assert.ok(L.includes(w), w);
});
