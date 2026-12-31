'use strict';
/* 27 Dec 2026 (night, Emmanuel, with a screenshot of "YouTube works only for the owner here"): "Open this up so other people can
   also use it ... we can give them like daily limits." One YouTube video for every member: 5 a day, the first 15 minutes. */
const test = require('node:test'), assert = require('node:assert'), fs = require('node:fs'), path = require('node:path');
const R = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const AI = R('supabase/functions/studio-ai/index.ts'), VW = R('studio/video-words.js'), HOME = R('studio/home.js');

/* rewritten 30 Dec 2026 (DECISIONS.md "the Creator Studio has no AI of its own"): the person's own assistant opens the link itself, so there is no
   daily counter for it any more (before: 5 a day each, counted before the app's AI was asked). The 15 minutes stay. */
/* 30 Dec 2026, evening (DECISIONS.md "instant things: the app's own AI again"): the app's own AI watches the video again, at once and with the 15 minutes as a hard cut; the tap costs one of the
   daily share like every instant thing. The assistant opens the link when the share is used up. */
test('the server takes one YouTube video from a member and watches the first 15 minutes itself; their own assistant is the second road', () => {
  const w = AI.slice(AI.indexOf('if (body.action === "words") {'), AI.indexOf('if (body.action === "remix") {'));
  assert.match(w, /const w = await who\(req, "words"\); if \(!w\.sub\) return out\(/, 'members only, as before');
  assert.match(w, /if \(ytm\) \{\n\s*const watch = body\.watch === true, h = await mine\(req, w, ask\)/); /* 31 Dec 2026: `watch` for YouTube too, and `now` (ask) */ assert.match(w, /quick: \{ prompt: watch \? YT_ASK\.replace\([^\n]*: YT_ASK, from: 0, to: YT_SECS,/, 'no second past the 15 minutes is looked at'); assert.match(w, /links: \[\{ url, what: "the video" \}\]/); assert.doesNotMatch(AI, /"ytwords"/, 'nothing is counted against the app\'s AI');
  assert.match(AI, /const YT_SECS = 900;/);
  assert.match(w, /the first " \+ YT_SECS \/ 60 \+ " minutes\./, 'only the first 15 minutes are asked for'); assert.match(w, /You cannot hear or read it\? Then send why, never a guess\./);
  assert.match(w, /return out\(req, 422, \{ error: "yt_unreadable", why: z\.body\.why \|\| "" \}\)/, 'a video YouTube will not show is said, not a crash');
  assert.ok(w.indexOf('if (ytm) {') < w.indexOf('(tiktok\\.com|instagram\\.com)'), 'YouTube is looked at before the TikTok and Instagram check');
  const re = /^https:\/\/(?:(?:www|m|music)\.)?(?:youtube\.com\/(?:watch\?(?:[^#\s]*&)?v=|shorts\/|live\/|embed\/)|youtu\.be\/)([\w-]{11})(?![\w-])/i;
  assert.ok(w.includes(String(re).slice(1, -2)), 'the pattern tested here is the one in the function');
  for (const ok of ['https://youtu.be/abcdefghijk', 'https://youtu.be/abcdefghijk?si=x', 'https://www.youtube.com/watch?v=abcdefghijk', 'https://m.youtube.com/watch?feature=share&v=abcdefghijk', 'https://www.youtube.com/shorts/abcdefghijk'])
    assert.strictEqual((re.exec(ok) || [])[1], 'abcdefghijk', ok);
  for (const no of ['https://www.youtube.com/@lena-kocht', 'https://www.youtube.com/playlist?list=PL1234567890', 'https://youtube.example/watch?v=abcdefghijk', 'https://evil.example/https://youtu.be/abcdefghijk', 'http://youtu.be/abcdefghijk'])
    assert.strictEqual(re.exec(no), null, no);
});

test('the phone sends a member\'s one YouTube video to "words"; the owner\'s still goes to the queue; a channel is refused in words', () => {
  assert.match(VW, /function isSingleWords\(d\) \{ return d\.lists\.length === 0 && d\.videos\.length === 1 && \(d\.videos\[0\]\.pf !== 'YouTube' \|\| !own\(\)\); \}/);
  assert.match(VW, /if \(!isSingleWords\(d\)\) return own\(\) \? startQueue\(raw\) : paint\(t\(d\.lists\.length \? 'chOwner' : 'oneOnly'\), true\);/, 'nobody but the owner is sent to the queue (it would only answer "owner only")');
  assert.match(VW, /m === 'yt_unreadable' \? t\('ytNo'\)/);
  for (const k of ['ytWait', 'ytNo', 'oneOnly', 'chOwner', 'bad']) { const m = new RegExp('\\b' + k + ": \\['([^']|\\\\')+', '([^']|\\\\')+', '([^']|\\\\')+'\\]").exec(VW); assert.ok(m, k + ' in EN, DE and ES'); }
  assert.doesNotMatch(HOME, /YouTube works only for the owner/);
  assert.match(HOME, /txS2: \['TikTok, Instagram or YouTube: everything that is said, as text\. YouTube: the first 15 minutes\.'/, 'the limit is said before the tap (30 Dec 2026: the 5 a day are gone)');
  assert.match(R('studio/index.html'), /video-words\.js\?v=9/);
});
