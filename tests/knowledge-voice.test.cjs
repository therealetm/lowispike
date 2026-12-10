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
test('knowledge-voice: members only, free Gemini only, daily caps', () => {
  assert.match(f, /error: "sign_in"/); assert.match(f, /error: "members_only"/); assert.match(f, /GEMINI_API_KEY/); assert.match(f, /NOTE_DAY = 15/);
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
test('voice note: the speech model gets only the answer, voiced in pieces so nothing is cut', () => {
  assert.doesNotMatch(f, /Read this warmly|Lies das freundlich/); assert.match(f, /function pieces/);
  const src = f.slice(f.indexOf('function pieces'), f.indexOf('async function voicePiece'));
  const pieces = new Function(src + '; return pieces;')();
  const t = 'One. ' + 'A longer sentence about hooks and scripts that keeps going. '.repeat(50);
  const p = pieces(t, 650); assert.ok(p.length > 1 && p.every((x) => x.length <= 1040)); assert.equal(p.join(' ').replace(/\s+/g, ' '), t.replace(/\s+/g, ' ').trim());
});
