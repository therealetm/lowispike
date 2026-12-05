// 5 Dec 2026: Misty content chat wears the food chat's design and has Speak, Voice note, mic and call; Words from a video lives in Knowledge.
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), R = __dirname + '/../';
const k = fs.readFileSync(R + 'studio/knowledge.js', 'utf8'), w = fs.readFileSync(R + 'studio/video-words.js', 'utf8'), f = fs.readFileSync(R + 'supabase/functions/knowledge-voice/index.ts', 'utf8'), c = fs.readFileSync(R + 'studio/kn-chat.css', 'utf8');
test('content chat uses the food chat look (generated CSS) and content quick replies', () => {
  assert.match(c, /#knchat\{/); assert.doesNotMatch(c, /#lwAsk/);
  assert.match(k, /Hook ideas/); assert.match(k, /What worked for founders/); assert.match(k, /Turn this into a script/); assert.match(k, /Ask Misty…/);
});
test('Speak is on-phone, voice note and call hearing go to knowledge-voice', () => {
  assert.match(k, /SpeechSynthesisUtterance/); assert.match(k, /functions\/v1\/knowledge-voice/); assert.match(k, /action: 'note'/); assert.match(k, /action: 'hear'/);
  assert.match(k, /data-kn="call"/); assert.match(k, /MediaRecorder/);
});
test('knowledge-voice: members only, free Gemini only, daily caps', () => {
  assert.match(f, /error: "sign_in"/); assert.match(f, /error: "members_only"/); assert.match(f, /GEMINI_API_KEY/); assert.match(f, /NOTE_DAY = 15/);
  assert.doesNotMatch(f, /openai|elevenlabs|texttospeech\.googleapis/i);
});
test('Words from a video is mounted inside Knowledge for the owner', () => {
  assert.match(w, /mount: mount/); assert.match(k, /StudioWords\.mount\(WHOST, jobExtra\)/); assert.doesNotMatch(k, /Profile › Words from a video/);
});
