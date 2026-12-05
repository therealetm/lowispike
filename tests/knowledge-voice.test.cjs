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
test('voice notes only on request or in voice-note mode; no Voice note button under answers', () => {
  assert.doesNotMatch(k, /data-kn="vn"/); assert.match(k, /data-kn="vmode"/); assert.match(k, /knVoiceMode/);
  const re = eval(k.match(/var VOICE_ASK = (\/.*\/i);/)[1]);
  ['send me a voice note about hooks', 'Schick mir eine Sprachnachricht', 'kannst du mir das als Sprachnachricht schicken', 'voice message please', 'mándame una nota de voz'].forEach((q) => assert.ok(re.test(q), q));
  ['give me 5 hook ideas', 'Was hat funktioniert?', 'how do I write a voiceover script'].forEach((q) => assert.ok(!re.test(q), q));
});
test('sound on iPhone: audio session, tap-woken player, mic paused while Misty talks', () => {
  assert.match(k, /navigator\.audioSession/); assert.match(k, /function audioOn/); assert.match(k, /micPause\(\); try/); assert.match(k, /SAYU = u/);
});
test('voice note: the speech model gets only the answer, voiced in pieces so nothing is cut', () => {
  assert.doesNotMatch(f, /Read this warmly|Lies das freundlich/); assert.match(f, /function pieces/);
  const src = f.slice(f.indexOf('function pieces'), f.indexOf('async function voicePiece'));
  const pieces = new Function(src + '; return pieces;')();
  const t = 'One. ' + 'A longer sentence about hooks and scripts that keeps going. '.repeat(50);
  const p = pieces(t, 650); assert.ok(p.length > 1 && p.every((x) => x.length <= 1040)); assert.equal(p.join(' ').replace(/\s+/g, ' '), t.replace(/\s+/g, ' ').trim());
});
