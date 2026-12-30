// 5 Dec 2026: Misty content chat wears the food chat's design and has Speak, Voice note, mic and call; Words from a video lives in Knowledge.
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), R = __dirname + '/../';
/* changed 10 Dec 2026 (owner message 13: one Studio screen, no separate AI chat): the Misty content chat (its CSS, Speak, voice notes and
   the call) is deleted from the Studio; questions go through the dock field (with its mic) and are answered in the Live window. Tests 1, 2,
   5 and 6 now pin that it is gone and what replaces it; the knowledge-voice server stays for clients that still have the old page. */
const k = fs.readFileSync(R + 'studio/knowledge.js', 'utf8'), w = fs.readFileSync(R + 'studio/video-words.js', 'utf8'), f = fs.readFileSync(R + 'supabase/functions/knowledge-voice/index.ts', 'utf8'), home = fs.readFileSync(R + 'studio/home.js', 'utf8');
test('the content chat and its generated CSS are gone; the dock field is the one AI input', () => {
  assert.ok(!fs.existsSync(R + 'studio/kn-chat.css')); assert.ok(!fs.existsSync(R + 'scripts/kn-chat-css.js'));
  assert.doesNotMatch(k, /knchat|Ask Misty…|Hook ideas/);
  assert.match(home, /<textarea id="stAsk" class="ld-field st-field"/);
});
test('Speak, voice notes and the call are gone from the Studio; the dock mic types the question on the phone', () => {
  assert.doesNotMatch(k, /SpeechSynthesisUtterance|functions\/v1\/knowledge-voice|data-kn="call"|MediaRecorder/);
  assert.match(home, /var SR = W\.SpeechRecognition \|\| W\.webkitSpeechRecognition/); assert.match(home, /REC\.interimResults = false/);
});
/* 30 Dec 2026 (DECISIONS.md "the Creator Studio has no AI of its own"): before, the app's free Gemini voice, 15 notes a day */
test('knowledge-voice: members only, no AI of the app: the person\'s own assistant speaks', () => {
  assert.match(f, /error: "sign_in"/); assert.match(f, /error: "members_only"/); assert.doesNotMatch(f, /GEMINI_API_KEY|generativelanguage/); assert.match(f, /await h\.ask\("voice", \{ kind: "voice"/);
  assert.doesNotMatch(f, /openai|elevenlabs|texttospeech\.googleapis/i);
});
test('Words from a video is mounted inside Knowledge for the owner', () => {
  assert.match(w, /mount: mount/); assert.match(k, /StudioWords\.mount\(WHOST, jobExtra\)/); assert.doesNotMatch(k, /Profile › Words from a video/);
});
test('no voice-note mode is left in the Studio client; the server still checks who asks', () => {
  assert.doesNotMatch(k, /data-kn="vn"|data-kn="vmode"|knVoiceMode|VOICE_ASK/);
  assert.match(f, /error: "sign_in"/); assert.match(f, /error: "members_only"/);
});
test('nothing in Knowledge plays sound any more; the dock mic stops on a second tap and never records audio', () => {
  assert.doesNotMatch(k, /navigator\.audioSession|function audioOn|SAYU = u/);
  assert.match(home, /if \(REC\) \{ try \{ REC\.stop\(\); \} catch \(e\) \{ \} REC = null;/); assert.doesNotMatch(home, /MediaRecorder|getUserMedia/);
});
/* rewritten 30 Dec 2026 (DECISIONS.md "the Creator Studio has no AI of its own"): before, the text was cut into pieces for the app's speech model
   (function pieces). One assistant now speaks one short text (at most 700 letters) into one sound file. */
test('the voice of a food video: exactly the words, one sound file in the person\'s own folder, an address that works for an hour', () => {
  const src = f.slice(f.indexOf('export const voicePrompt'), f.indexOf('Deno.serve(')).replace('export const voicePrompt = (text: string, lang: string) =>', 'return (text, lang) =>');
  const say = new Function('LANG', src)({ en: 'English', de: 'German', es: 'Spanish' })('Erst der Reis, dann der Lachs.', 'de');
  assert.match(say, /in German/); assert.match(say, /Say exactly these words, nothing before or after them, no music/); assert.ok(say.endsWith('THE WORDS:\nErst der Reis, dann der Lachs.')); assert.match(say, /make_file\.put_it_at/);
  assert.match(f, /const VOICE_MAX = 700/); assert.match(f, /clip\(body\.text, VOICE_MAX\)/); assert.match(f, /expiresIn: 3600/); assert.match(f, /mime: \["audio\/mpeg", "audio\/mp4", "audio\/wav"\]/);
  assert.match(f, /if \(\["plate", "note", "hear"\]\.includes\(String\(body\.action\)\)\) return out\(req, 409, \{ error: "app_old" \}\);/, 'what the old app still asks for is told that it is old');
});
