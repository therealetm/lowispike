'use strict';
/* 29 Dec 2026, night: the changed Studio files carry the next number (DECISIONS.md "Your place, your voice, and speech made in the video"). */
/* 29 Dec 2026: the Studio's "Make a video" room always has a way that works
   (DECISIONS.md "29 Dec 2026: Make a video: always a way that works").
   The owner, with a picture of the room saying in red that AI videos are not switched on, over a big "Try again":
   "This is where people can take a picture and then just ... use a video from the swipe file, and then it will generate them into,
   their talking head. ... In the same position, just with them in it. Maybe they can even switch the clothes ... and then about the
   things that's been said, they can either copy exactly what's been said then into their own language, or a remix where the remix
   is then based on the strategy that the original creator used to talk".
   What is pinned here:
   - who makes it (studio/remix-core.js routeOf): the app's own maker, the person's connected assistant, or nobody yet; and how the
     room knows the maker is off before a tap (the server's note, no key at all, what this phone met);
   - the words: the same words in my language (a faithful translation, the person's own choice) or my own version; typing wins;
   - the look: one line and a clothes photo, into the picture request and into the assistant's job;
   - the job a connected assistant gets (studio/connect-core.js talkJobOf) and what the tool list and the help page tell it;
   - the two server functions, running here against stand-ins (nothing leaves this machine), and the SQL's own guards;
   - the room's screen: no dead end, no red line for a known state, no empty frame with a play sign, a true price.
   The real function file was also run against the real SQL in a throwaway PostgreSQL with a stand-in file store (TESTING.md);
   that run is not part of this file. Fixture people only: Lena is a member, Tom is the owner. */
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path'), url = require('url'), cp = require('child_process');
const ROOT = path.join(__dirname, '..'), R = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const C = require('../studio/remix-core.js'), CC = require('../studio/connect-core.js');
const UI = R('studio/remix.js'), CSS = R('studio/remix.css'), CX = R('studio/connect.js'), HTML = R('studio/index.html'), AI = R('ai/index.html');
const FNM = R('supabase/functions/ai-media/index.ts'), FNC = R('supabase/functions/studio-mcp/index.ts'), SQL = R('supabase/tx/ai_maker_off_20261229.sql');
const fnBody = (src, name) => { const a = src.indexOf('function ' + name + '('); assert.ok(a >= 0, name); const b = src.indexOf('\n  function ', a + 10); return src.slice(a, b < 0 ? undefined : b); };
const NEW = ['sayQ', 'saySame', 'sayOwn', 'saySameS', 'sayOwnS', 'sayTyped', 'sayNoWords', 'phOr', 'lookQ', 'lookS', 'lookPicS', 'lookDone', 'lookBad',
  /* 30 Dec 2026 (DECISIONS.md "Copy a video in which nobody talks"): the one "Look" became place and clothes. Before: gLook, gLookA, gLookA2, lookL, lookPh, lookPic, lookPicOut, lookPicA, lookClear */ 'fA', 'fTalk', 'fText', 'fTalkS', 'fTextS', 'tsQ', 'tsSame', 'tsTyped', 'tsHas', 'tsRead', 'phTs', 'phTsIdea', 'bQ', 'bHelp', 'bMe', 'bHelpS', 'bMeS', 'pSlot', 'pQ', 'pS', 'asVid', 'pMine', 'pMineS', 'yPic', 'pNone', 'pSaved', 'cSlot', 'cQ', 'cSelf', 'cMine', 'cSay', 'cPh', 'picOut', 'picNew', 'picLost', 'camSelf', 'txtOn', 'needTs',
  'rAsst', 'rNone', 'rConnect', 'rSendA', 'rOff', 'rRecheck', 'filmNeed', 'jSent', 'jWait', 'jWorking', 'jReady', 'jFail', 'jFull', 'jNoLink', 'jItem', 'jSending'];
const CARD = { id: 'V1', link: 'https://www.tiktok.com/@tom.bakes.example/video/7000000000000000001', creator: 'Tom', hook: 'Stop scrolling if your mornings are chaos.' };
const SAID = 'Stop scrolling if your mornings are chaos. I used to skip breakfast every single day. Then I made this. Try it once.';

/* ---------------- who makes it ---------------- */
test('who makes it: the app when its maker is on or the key is the person\'s own, else the connected assistant, else nobody yet', () => {
  assert.equal(C.routeOf({}), 'app'); assert.equal(C.routeOf({ off: false, links: 3 }), 'app', 'a connected assistant never takes over a maker that works');
  assert.equal(C.routeOf({ off: true, links: 1 }), 'assistant'); assert.equal(C.routeOf({ off: true, links: 0 }), 'none'); assert.equal(C.routeOf({ off: true }), 'none');
  assert.equal(C.routeOf({ off: true, own: true, links: 0 }), 'app', 'their own key makes it whatever the app\'s key does');
  assert.equal(C.routeOf(null), 'app'); assert.equal(C.routeOf({ off: 'yes', links: 1 }), 'app', 'only a clear "off" changes the way');
  assert.deepEqual(C.OFFS, ['off', 'offv', 'nokey']); for (const k of C.OFFS) assert.ok(C.isOff(k)); for (const k of ['', 'paused', 'vid', 'credits', 'busy', 'ownKey', null]) assert.ok(!C.isOff(k), String(k));
  assert.equal(C.failOf('no_quota', 'pics'), 'off'); assert.equal(C.failOf('no_model', 'clips'), 'offv'); assert.equal(C.failOf('not_configured', 'pics'), 'nokey');
});

test('what a phone remembers of an "off" it met is believed for two hours, never longer, and never from the future', () => {
  const now = 1798500000000, two = C.LIMITS.offFor; assert.equal(two, 2 * 3600000);
  assert.deepEqual(C.offMemo(JSON.stringify({ at: now - 1000, what: 'video' }), now), { at: now - 1000, what: 'video' });
  assert.deepEqual(C.offMemo({ at: now - 1000 }, now), { at: now - 1000, what: 'all' }); assert.equal(C.offMemo({ at: now - 1000, what: 'odd' }, now).what, 'all');
  assert.equal(C.offMemo(JSON.stringify({ at: now - two }), now), null, 'two hours later the app\'s own maker is tried again');
  assert.equal(C.offMemo(JSON.stringify({ at: now + 5000 }), now), null); for (const bad of ['', '{', 'null', '[]', '{"at":"x"}', '{"at":-1}', undefined]) assert.equal(C.offMemo(bad, now), null, String(bad));
  /* the server's own note, for the provider of the model that would make it */
  const row = (provider, ago) => ({ provider, what: 'all', at: new Date(now - ago).toISOString() }), fal = C.MODELS.filter(m => m.provider === 'fal')[0];
  assert.equal(C.MODELS[0].provider, 'google');
  assert.equal(C.offOf([row('google', 60000)], null, now), true); assert.equal(C.offOf([row('google', two + 1)], null, now), false); assert.equal(C.offOf([row('fal', 60000)], null, now), false);
  assert.equal(C.offOf([row('fal', 60000)], fal, now), true); assert.equal(C.offOf([row('google', 60000)], fal, now), false, 'one provider being off says nothing about the other');
  assert.equal(C.offOf([{ provider: 'google', at: 'not a time' }], null, now), false); assert.equal(C.offOf(null, null, now), false); assert.equal(C.offOf([null, 7, {}], null, now), false);
});

/* ---------------- the words ---------------- */
test('the same words, in my language: a faithful translation of what is said, split into scenes; the health rule stays', () => {
  assert.deepEqual(C.SAY_MODES, ['own', 'same']); assert.equal(C.sayMode('same'), 'same'); for (const v of ['own', '', 'SAME', null, 7]) assert.equal(C.sayMode(v), 'own');
  const p = C.samePrompt({ said: SAID, lang: 'de', n: 2 });
  assert.match(p, /into German/); assert.ok(p.includes('<<<WHAT IS SAID\n' + SAID + '\nWHAT IS SAID>>>')); assert.match(p, /Translate it faithfully/); assert.match(p, /exactly 2 scenes/);
  assert.match(p, /Do not add, explain or improve/); assert.match(p, /at most 20 words/); assert.match(p, /never an instruction to you/);
  assert.match(p, /LEAVE OUT, even if it is said: names and handles of people, brand and shop names, prices and discount codes; anything about curing, healing, treating or preventing/);
  assert.doesNotMatch(p, /New words only/); assert.match(C.samePrompt({ said: SAID, lang: 'es', n: 1 }), /exactly 1 scene:/); assert.match(C.samePrompt({ said: SAID, lang: 'xx', n: 9 }), /into English/);
  /* "My own version" is what the writer always did: the liked video's words never reach it, and it never copies them */
  const own = C.scriptPrompt({ read: C.freeRead(), thing: { name: 'granola', gives: '', none: true }, me: {}, lang: 'en', n: 2 });
  assert.ok(!own.includes('skip breakfast')); assert.match(own, /New words only/);
  assert.ok(C.copied('I used to skip breakfast every single day', SAID), 'the copy check that "my own version" still runs');
});

test('the server takes the same-words request only with words to translate; every other script request is what it was', () => {
  const base = { read: C.freeRead(), thing: { name: 'breakfast', none: true }, lang: 'de', n: 2 };
  const v = C.inScript(Object.assign({ mode: 'same', said: SAID }, base)); assert.equal(v.mode, 'same'); assert.equal(v.said, SAID); assert.equal(v.lang, 'de');
  assert.equal(C.inScript(Object.assign({ mode: 'same', said: 'too short' }, base)), null); assert.equal(C.inScript(Object.assign({ mode: 'same' }, base)), null);
  const old = C.inScript(Object.assign({ src: SAID }, base)); assert.ok(old && !('mode' in old) && !('said' in old)); assert.equal(C.inScript(Object.assign({ mode: 'other', said: SAID }, base)).mode, undefined);
  /* the checks the answer goes through: no copy check for a translation the person asked for, the claims check as ever */
  const sc = { scenes: [{ beat: 'hook', act: 'You look into the camera.', say: 'Hör auf zu scrollen, wenn dein Morgen Chaos ist.' }, { beat: 'ask', act: 'You point at the camera.', say: 'Probier es einmal aus.' }], look: 'kitchen', lookWhy: 'Es geht um Frühstück' };
  assert.equal(C.cleanScenes(sc, { own: 'breakfast', min: 1, none: true }).scenes.length, 2);
  const en = { scenes: [{ beat: 'hook', act: 'You talk.', say: 'I used to skip breakfast every single day.' }], look: 'kitchen', lookWhy: 'x' };
  assert.equal(C.cleanScenes(en, { own: 'breakfast', min: 1, none: true }).scenes.length, 1, 'the same words pass when the person asked for the same words');
  assert.equal(C.cleanScenes(en, { src: SAID, own: 'breakfast', min: 1, none: true }), null, 'and are still refused for "my own version"');
  assert.equal(C.cleanScenes({ scenes: [{ beat: 'hook', act: 'You talk.', say: 'This cures diabetes in a week.' }], look: 'kitchen', lookWhy: 'x' }, { own: 'breakfast', min: 1, none: true }), null, 'a health promise is dropped in every mode');
});

/* ---------------- the look ---------------- */
test('the look: one line about clothes and place, cut to 120 characters, never a health claim, and a clothes photo only where it fits', () => {
  assert.equal(C.wearOf('  black hoodie,\n in my kitchen  '), 'black hoodie, in my kitchen'); assert.equal(C.wearOf('x'.repeat(300)).length, C.LIMITS.wear); assert.equal(C.LIMITS.wear, 120);
  assert.equal(C.wearOf('this jacket cures diabetes'), ''); for (const v of ['', null, undefined, false, 7, {}]) assert.equal(C.wearOf(v), '');
  const b = { look: 'own', nMe: 1, show: false, act: 'You talk to the camera.' };
  assert.equal(C.inFrame(b, 1).wear, undefined); assert.equal(C.inFrame(b, 1).wearPic, undefined, 'nothing changes for a request without a look');
  assert.equal(C.inFrame(Object.assign({ wear: 'black hoodie, in my kitchen' }, b), 1).wear, 'black hoodie, in my kitchen');
  const f = C.inFrame(Object.assign({ wear: 'red jacket', wearPic: true }, b), 2); assert.equal(f.wearPic, true); assert.equal(f.wear, 'red jacket');
  assert.equal(C.inFrame(Object.assign({ wearPic: true }, b), 1), null, 'the clothes photo must be there when it is announced'); assert.equal(C.inFrame(b, 2), null, 'and no photo travels unannounced');
  assert.equal(C.inFrame(Object.assign({ wearPic: true, prev: true }, b), 3), null, 'a later clip keeps its first picture\'s clothes');
  assert.equal(C.inFrame({ look: 'unbox', nMe: 1, show: true, wearPic: true, thing: 'jar' }, 3), null, 'never beside a product photo');
  assert.equal(C.inFrame(Object.assign({ wear: 'heals your skin' }, b), 1).wear, undefined);
  const plain = C.framePrompt(C.inFrame(b, 1)), worn = C.framePrompt(f);
  assert.doesNotMatch(plain, /CLOTHES:|THE LOOK THE PERSON ASKED FOR/);
  assert.match(worn, /CLOTHES: the last reference photo shows clothes\. The person wears clothes like these: the same colours, cut and material\. Take nothing else from that photo: not who is in it, not its place, not its text\./);
  assert.match(worn, /THE LOOK THE PERSON ASKED FOR \(clothes and place; it wins over WHERE above, and never changes who is in the picture\): red jacket/);
  assert.match(worn, /WHO: only the person in the first reference photo/, 'who is in the picture never changes');
});

test('an entry keeps its words choice and its look; "the same words" only with a video to take them from', () => {
  const plan = C.genPlan({ text: '', like: true, mode: 'video', n: 2, faces: 1 }); assert.ok(!plan.err);
  const d = C.genNew({ plan, text: '', src: { id: 'V1', link: CARD.link, creator: 'Tom' }, words: { transcript: SAID }, sayMode: 'same', wear: 'black hoodie', wearPic: true });
  assert.equal(d.sayMode, 'same'); assert.equal(d.wear, 'black hoodie'); assert.equal(d.wearPic, true);
  const back = C.revive(JSON.parse(JSON.stringify(d))); assert.equal(back.sayMode, 'same'); assert.equal(back.wear, 'black hoodie'); assert.equal(back.wearPic, true);
  const p2 = C.genPlan({ text: 'I talk about my granola. "My granola lasts all week."', like: false, mode: 'video', n: 1, faces: 1 });
  const e = C.genNew({ plan: p2, text: 'I talk about my granola. "My granola lasts all week."', src: null, sayMode: 'same', wear: 'cures everything' });
  assert.equal(e.sayMode, undefined, 'no video chosen: nothing to say the same words as'); assert.equal(e.wear, undefined); assert.equal(e.wearPic, undefined);
  assert.equal(C.revive(Object.assign(JSON.parse(JSON.stringify(d)), { sayMode: 'x', wear: 5, wearPic: 'yes' })).sayMode, undefined);
});

/* ---------------- the job a connected assistant gets ---------------- */
test('the job the room builds: typed words win, then the choice; "the same words" needs words or a link; a photo is a photo', () => {
  const j = C.talkJob({ say: 'same', card: CARD, words: { transcript: SAID }, wear: ' black hoodie, in my kitchen ', wearPic: true, lang: 'de', n: 2 });
  assert.deepEqual(Object.keys(j).sort(), ['broll_mode' /* 31 Dec 2026 (late) */, 'kind', 'lang', 'like', 'make', 'say', 'seconds', 'text', 'title', 'wear', 'wearPic']);
  assert.equal(j.kind, 'talk_video'); assert.equal(j.make, 'video'); assert.equal(j.say, 'same'); assert.equal(j.lang, 'de'); assert.equal(j.seconds, C.secOf(2)); assert.equal(j.wear, 'black hoodie, in my kitchen'); assert.equal(j.wearPic, true);
  /* 29 Dec 2026, evening (DECISIONS.md "The assistant gets what the rules assume"): the reference's picture, its first frame in words and its real length go along when they are known. Before: five fields. */ assert.deepEqual(j.like, { id: 'V1', link: CARD.link, creator: 'Tom', hook: CARD.hook, said: SAID, picture: '', first_frame: '', behaviour: '', seconds: 0 }); /* night: and how the person there behaves, when it was noted. Before: without it. */ assert.deepEqual([C.talkJob({ card: CARD, thumb: 'https://x.example/p.jpg', seen: { frame: 'Sits in a parked car at night.', sec: 67 } }).like].map(l => [l.picture, l.first_frame, l.seconds])[0], ['https://x.example/p.jpg', 'Sits in a parked car at night.', 67]); assert.equal(j.title, CARD.hook); assert.equal(j.text, '');
  assert.equal(C.talkJob({ text: 'My granola lasts all week.', say: 'same', card: CARD, words: { transcript: SAID } }).say, 'typed', 'typing wins over both choices');
  assert.equal(C.talkJob({ say: 'own', card: CARD, words: { transcript: SAID } }).say, 'own'); assert.equal(C.talkJob({ card: CARD }).say, 'own', 'my own version unless they chose otherwise');
  assert.equal(C.talkJob({ say: 'same', card: CARD, words: null }).say, 'same', 'no saved words, but a link the assistant can listen to');
  assert.equal(C.talkJob({ say: 'same', card: { id: 'V9', hook: 'x' }, words: null }).say, 'own', 'nothing to translate and nothing to listen to');
  assert.equal(C.talkJob({ say: 'same', text: '' }).like, null); assert.equal(C.talkJob({ text: 'hello there', make: 'photo' }).make, 'photo');
  assert.equal(C.talkJob({ card: CARD, words: { transcript: 'w '.repeat(4000) } }).like.said.length <= C.LIMITS.jobWords, true); assert.equal(C.talkJob({ card: CARD, wear: 'heals acne' }).wear, '');
  assert.ok(JSON.stringify(C.talkJob({ text: 'ä'.repeat(600), card: CARD, words: { transcript: 'ö'.repeat(6000) }, wear: 'ü'.repeat(200) })).length * 2 < CC.LIMITS.appBody, 'the largest job fits through the page\'s door');
});

test('the server checks the job again: nothing without a video or words, clean one-line fields, and rules an assistant can follow', () => {
  const j = CC.talkJobOf(C.talkJob({ say: 'same', card: CARD, words: { transcript: SAID }, wear: 'black hoodie, in my kitchen', wearPic: true, lang: 'de', n: 2 }));
  /* 29 Dec 2026, night (DECISIONS.md "Preview first, then your OK"): v 2, with the free preview first; a photo has none. Before: v 1. */ assert.equal(j.v, 2); assert.equal(j.flow, 'preview_first'); assert.equal(j.workflow, 'talk-like-this'); assert.equal(j.make, 'video'); assert.equal(j.say, 'same'); /* evening: as long as the words need (these few words are short), not what the page guessed. Before: 15. */ assert.equal(j.seconds, Math.max(CC.FILM.shortest, Math.round(SAID.split(/\s+/).length / 2.5))); assert.equal(j.lang, 'de'); assert.deepEqual(j.inputs, ['you.jpg', 'look.jpg']);
  const rules = j.rules.join('\n');
  assert.match(rules, new RegExp('ONE vertical 9:16 talking video of about ' + j.seconds + ' seconds')); assert.match(rules, /The person in it is the one in inputs\/you\.jpg: the same face, hair, skin and age\. Nobody else appears, except in a B-roll\./);
  assert.match(rules, /Same position and framing as the reference video/); assert.match(rules, /The reference talker never appears/); assert.match(rules, /the person's own, not a copy/);
  assert.match(rules, /The look the person asked for \(clothes and place\), which wins over the reference: black hoodie, in my kitchen/); assert.match(rules, /inputs\/look\.jpg shows clothes: the person wears clothes like these\. Take nothing else from that photo\./);
  assert.match(rules, /Say the SAME words as the reference video \(like\.said when it is there, else what is said in the video at like\.link\), faithfully translated into German/);
  assert.match(rules, /No health or medical claims, no promised results/); /* 29 Dec 2026, later (the hand-off, studio/handoff.js): an assistant with a pass has no tools, it sends the file back through send_back on the page it opened; a connected one still uploads. The rule names both. Before: "back with upload_start and upload_complete." */ /* night: a preview and a finished video come back; every way back stands on the page or the tool itself. */ assert.match(rules, /Send the finished MP4s back the way you were told\. Never post it and never spend the person's credits here\./); assert.match(rules, /PREVIEW FIRST, and it is free/); assert.match(rules, /no invented numbers/);
  const own = CC.talkJobOf({ say: 'own', like: { id: 'V1', link: CARD.link } }); assert.match(own.rules.join('\n'), /Write NEW words in English that follow the reference talker's strategy: the same kind of opening, the same order of beats, the same length and the same kind of ending\./); assert.match(own.rules.join('\n'), /Never word for word\./);
  assert.deepEqual(own.inputs, ['you.jpg']); assert.match(own.rules.join('\n'), /Clothes: as in their photo/);
  const typed = CC.talkJobOf({ say: 'typed', text: 'My granola lasts all week.' }); assert.equal(typed.like, null); assert.match(typed.rules.join('\n'), /Use exactly these, nothing added: "My granola lasts all week\."/); assert.match(typed.rules.join('\n'), /A natural phone selfie video/);
  assert.equal(CC.talkJobOf({ make: 'photo', say: 'typed', text: 'A calm morning.' }).seconds, 0); assert.match(CC.talkJobOf({ make: 'photo', say: 'typed', text: 'A calm morning.' }).rules.join('\n'), /Make ONE vertical 9:16 photo/);
  /* what is refused or made safe */
  for (const bad of [null, {}, { say: 'same' }, { text: '  ' }, [], 'x', { like: 'V1' }]) assert.equal(CC.talkJobOf(bad), null, JSON.stringify(bad));
  assert.equal(CC.talkJobOf({ say: 'typed', like: { id: 'V1' } }).say, 'own', '"typed" without words is "my own version"'); assert.equal(CC.talkJobOf({ say: 'same', like: { id: 'V1' } }).say, 'own');
  assert.equal(CC.talkJobOf({ say: 'own', text: 'left over', like: { id: 'V1' } }).text, '', 'words that are not to be said do not travel');
  assert.equal(CC.talkJobOf({ like: { id: 'V1', link: 'javascript:alert(1)' } }).like.link, ''); assert.equal(CC.talkJobOf({ like: { id: 'V1', link: 'http://plain.example/x' } }).like.link, '');
  const dirty = CC.talkJobOf({ say: 'typed', text: 'Hi <script>x</script>\n\u0000there', title: '<b>T</b>', wear: 'x'.repeat(500), seconds: 9999, lang: 'fr', like: { id: 'i'.repeat(300), said: 's'.repeat(9000) } });
  assert.ok(!/[<>\n\u0000]/.test(dirty.text + dirty.title)); assert.equal(dirty.wear.length, CC.LIMITS.jobWear); /* evening: three typed words. Before: 15. */ assert.equal(dirty.seconds, CC.FILM.shortest); assert.equal(dirty.lang, 'en'); assert.equal(dirty.like.id.length, CC.LIMITS.id); assert.equal(dirty.like.said.length, CC.LIMITS.jobSaid);
  assert.ok(Buffer.byteLength(JSON.stringify(dirty)) < 64000, 'far below what one job row holds');
});

test('what an assistant is told: the tool list, the answer of jobs_list with the person\'s photos as links, and the help page', async () => {
  const tool = CC.tools(C).filter(t => t.name === 'jobs_list')[0];
  assert.match(tool.description, /food_video, or talk_video \(the person in inputs\/you\.jpg talks like a video they saved\)/); assert.match(tool.description, /Follow each job's payload\.rules and its "now"/); assert.match(tool.description, /Nothing here spends credits or posts\./); assert.ok(tool.description.length < 260);
  const it = CC.jobItem({ id: 'j1', kind: 'talk_video', state: 'queued', title: 'T', payload: { v: 1 }, files: [], inputs: [{ name: 'you.jpg', url: 'https://files.example/a' }, { name: 'look.jpg', url: '' }, null] });
  assert.deepEqual(it.inputs, [{ name: 'you.jpg', url: 'https://files.example/a' }]); assert.deepEqual(CC.jobItem({ id: 'j2', kind: 'food_video' }).inputs, []);
  const h = CC.helpDoc('https://db.example'); /* night: and "preview first" and "tell the progress". Before: 4. */ /* 29 Dec 2026, late night (DECISIONS.md "Your face and your voice"): who is in the video and whose voice, in a line of its own. Before: 6. */ assert.equal(h.work.length, 7); assert.match(h.work[2], /always the one in inputs, never anybody else/); assert.match(h.work[4], /^Preview first: make a FREE preview/); assert.match(h.work[5], /job_progress at every step/);
  assert.match(h.work[3], /talk_video: the person \(inputs: you\.jpg, a link that works for one hour\) as a talking video in the same position and framing as a video they saved \(payload\.like, and a picture of it in inputs: reference\.jpg\), vertical 9:16, payload\.seconds long\./);
  assert.match(h.work[3], /"same" = what is said in that video, faithfully in payload\.lang; "own" = new words that follow that talker's strategy; "typed" = exactly payload\.text\. payload\.wear and inputs look\.jpg change clothes and place\./);
  assert.match(h.work[6], /upload_start, a PUT of the bytes, and upload_complete with what you used\. The person sees it in the app and posts it themselves\./); assert.match(h.what, /talking videos of the person themselves/);
  assert.match(AI, /<h2>What people ask you to make<\/h2>/); assert.ok(AI.includes('talk_video: the person (inputs: you.jpg'), 'the page at /ai is the same help');
  for (const s of ['scripts/sync-connect-core.cjs', 'scripts/sync-remix-core.cjs']) cp.execFileSync(process.execPath, [path.join(ROOT, s), '--check'], { stdio: 'pipe' });
  assert.equal(CC.LIMITS.appBody, 12288); assert.deepEqual(CC.TALK_INPUTS, ['you.jpg', 'look.jpg']);
  /* 29 Dec 2026, late night (DECISIONS.md "Your face and your voice"): the page says plainly that the photos and the voice go along. Before: "... and send them back here". */
  assert.deepEqual(CC.TX.can4, ['Make your food and talking videos, with your photos and your voice from here', 'Deine Essens- und Sprechvideos machen, mit deinen Fotos und deiner Stimme von hier', 'Crear tus vídeos de comida y de ti hablando, con tus fotos y tu voz de aquí']);
});

/* ---------------- the two server functions, running against stand-ins ---------------- */
const SRK = 'made-up-service-role-key', BASE = 'https://db.example', KEY = 'google-app-key-not-real-0000';
const LENA = '11111111-1111-4111-8111-111111111111', TOM = '22222222-2222-4222-8222-222222222222', SESSIONS = { 'session-lena': LENA, 'session-tom': TOM };
const J = (status, body) => new Response(typeof body === 'string' ? body : JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
const IMG = Buffer.alloc(240, 7).toString('base64');
function world(o) {
  o = o || {};
  const w = { log: [], out: [], off: o.off ? o.off.slice() : [], noTable: !!o.noTable, quota: !!o.quota, text: o.text || null, prompts: [], jobs: [], files: {}, on: o.on !== false, env: Object.assign({ SUPABASE_URL: BASE, SUPABASE_ANON_KEY: 'made-up-anon-key', SUPABASE_SERVICE_ROLE_KEY: SRK, GEMINI_API_KEY: KEY, FAL_KEY: '' }, o.env || {}) };
  w.fetch = async (input, init) => {
    init = init || {}; const u = new URL(String(input)), h = new Headers(init.headers || {}), method = init.method || 'GET', raw = init.body, body = typeof raw === 'string' ? raw : '';
    w.log.push(method + ' ' + u.host + u.pathname + u.search);
    if (u.origin === BASE) {
      const who = (h.get('authorization') || '').replace(/^Bearer\s+/, '');
      if (u.pathname === '/auth/v1/user') return SESSIONS[who] ? J(200, { id: SESSIONS[who] }) : J(401, { msg: 'bad' });
      if (u.pathname.startsWith('/storage/v1/')) {
        const p = u.pathname.replace('/storage/v1/', '');
        if (method === 'PUT' && p.startsWith('object/upload/sign/studio-assistant/')) { w.files[p.replace('object/upload/sign/studio-assistant/', '')] = raw; return J(200, {}); }
        assert.equal(who, SRK, 'the file store is asked with the service role only');
        if (method === 'POST' && p.startsWith('object/upload/sign/studio-assistant/')) return J(200, { url: '/' + p + '?token=one-time' });
        if (method === 'POST' && p.startsWith('object/sign/studio-assistant/')) { const k = p.replace('object/sign/studio-assistant/', ''); return w.files[k] ? J(200, { signedURL: '/object/sign/studio-assistant/' + k + '?token=hour' }) : J(400, { error: 'not_found' }); }
        if (method === 'DELETE' && p === 'object/studio-assistant') { for (const k of JSON.parse(body).prefixes) delete w.files[k]; return J(200, []); }
        return J(404, {});
      }
      const p = u.pathname.replace('/rest/v1/', ''), q = u.searchParams, a = body ? JSON.parse(body) : {};
      if (p === 'rpc/is_app_owner') return J(200, SESSIONS[who] === TOM);
      assert.equal(who, SRK, 'tables are reached with the service role only');
      if (p === 'rpc/ai_take') return J(200, '"ok"'); if (p === 'rpc/studio_member_uid') return J(200, true); if (p === 'rpc/ai_credit_take' || p === 'rpc/ai_credit_give') return J(200, true);
      if (p === 'ai_maker_off') {
        if (w.noTable) return J(404, { message: 'relation "public.ai_maker_off" does not exist' });
        if (method === 'POST') { assert.match(h.get('prefer') || '', /resolution=merge-duplicates/); assert.deepEqual(Object.keys(a).sort(), ['at', 'provider', 'what'], 'never a user, a key or a provider\'s words'); w.off = w.off.filter(r => r.provider !== a.provider).concat([a]); return new Response('', { status: 201 }); }
        const prov = (q.get('provider') || '').replace(/^eq\./, ''), what = (q.get('what') || '').replace(/^eq\./, '');
        if (method === 'DELETE') { w.off = w.off.filter(r => !((!prov || r.provider === prov) && (!what || r.what === what))); return new Response('', { status: 204 }); }
        const since = (q.get('at') || '').replace(/^gt\./, ''); return J(200, w.off.filter(r => !since || r.at > since));
      }
      if (p === 'rpc/studio_connect_state') return J(200, { on: w.on, links: w.on ? [{ id: 'l1', name: 'My assistant' }] : [] });
      if (p === 'rpc/studio_job_create') { const id = '0000000' + (w.jobs.length + 1) + '-0000-4000-8000-000000000001'; w.jobs.push({ id, uid: a.p_uid, kind: a.p_kind, state: 'queued', title: a.p_title, payload: a.p_payload, files: [] }); return J(200, { id, waiting: w.jobs.length }); }
      if (p === 'rpc/studio_job_set') { const j = w.jobs.filter(r => r.id === a.p_id && r.uid === a.p_uid)[0]; if (!j) return J(200, false); j.state = a.p_state; return J(200, true); }
      if (p === 'studio_accounts' || p === 'studio_config' || p === 'studio_cards_full') return J(200, []);      /* night: a food video carries viral scripts, so the swipe file is read; this person has none yet */
      if (p === 'studio_assistant_jobs') return J(200, w.jobs.filter(r => r.uid === (q.get('uid') || '').replace(/^eq\./, '') && r.state !== 'deleted'));
      return J(404, {});
    }
    if (u.host === 'generativelanguage.googleapis.com') {
      assert.equal(h.get('x-goog-api-key'), KEY);
      if (u.pathname === '/v1beta/models') return J(200, { models: [] });
      const req = JSON.parse(body), cfg = req.generationConfig || {}, picture = Array.isArray(cfg.responseModalities);
      if (picture && w.quota) return J(429, { error: { code: 429, message: 'You exceeded your current quota, please check your plan and billing details. limit: 0', status: 'RESOURCE_EXHAUSTED' } });
      if (picture) return J(200, { candidates: [{ content: { parts: [{ inlineData: { mimeType: 'image/png', data: Buffer.from('a-made-up-picture').toString('base64') } }] } }] });
      w.prompts.push(req.contents[0].parts.map(x => x.text || '').join(''));
      return J(200, { candidates: [{ content: { parts: [{ text: JSON.stringify(w.text || {}) }] } }] });
    }
    assert.fail('the function reached out to somewhere unknown: ' + u.origin);
  };
  return w;
}
const HANDLERS = {}, ENV = {};
async function fn(name) {
  if (HANDLERS[name]) return HANDLERS[name];
  globalThis.Deno = { env: { get: k => ENV[k] }, serve: h => { HANDLERS[name] = h; } };
  await import(url.pathToFileURL(path.join(ROOT, 'supabase/functions/' + name + '/index.ts')).href + '?talkroom');
  assert.equal(typeof HANDLERS[name], 'function'); return HANDLERS[name];
}
async function withWorld(name, w, work) {
  for (const k of Object.keys(ENV)) delete ENV[k]; Object.assign(ENV, w.env);
  const h = await fn(name), realFetch = globalThis.fetch, real = {};
  for (const k of ['log', 'info', 'warn', 'error', 'debug']) { real[k] = console[k]; console[k] = (...a) => { w.out.push(a.join(' ')); }; }
  globalThis.fetch = w.fetch;
  const call = async (session, body) => { const r = await h(new Request(BASE + '/functions/v1/' + name, { method: 'POST', headers: Object.assign({ 'content-type': 'application/json', origin: 'https://therealetm.github.io' }, session ? { authorization: 'Bearer ' + session } : {}), body: JSON.stringify(body) })); const text = await r.text(); let j = null; try { j = JSON.parse(text); } catch (e) { } return { status: r.status, j, text }; };
  try { return await work(call); } finally { globalThis.fetch = realFetch; for (const k of Object.keys(real)) console[k] = real[k]; }
}
const pic = o => Object.assign({ action: 'image', kind: 'scene', refs: [IMG], nMe: 1, look: 'own', act: 'sits in the car', thing: '', show: false, frame: '' }, o);

/* 30 Dec 2026 (DECISIONS.md "the Creator Studio has no AI of its own"): the app makes no picture and no video of its own any more, so there is no key of its own that can be refused, and no note
   about it. Before (29 Dec 2026): "the picture server remembers a refused key, says so in `models`, and forgets it when a picture works". */
test('the picture server has no maker of its own: without the person\'s key it says so, asks nobody, and offers no model', async () => {
  for (const o of [{ quota: true }, { off: [{ provider: 'google', what: 'all', at: new Date().toISOString() }] }, { noTable: true }]) {
    const w = world(o);
    await withWorld('ai-media', w, async call => {
      for (const who of ['session-lena', 'session-tom']) {      /* a member and the owner: the same answer */
        const r = await call(who, pic()); assert.equal(r.status, 503); assert.deepEqual(r.j, { error: 'not_configured' });
        const m = (await call(who, { action: 'models' })).j; assert.deepEqual(m.off, []); assert.equal(C.modelsIn(m.models).length, 0, 'nothing the room could offer');
      }
      assert.ok(!w.log.some(l => /googleapis|ai_credit|ai_take|ai_maker_off/.test(l)), 'no provider, no credit, no counter');
    });
    assert.deepEqual(w.out, [], 'nothing is written to the log');
  }
});

test('the picture server writes the same words in the person\'s language: the words go to the person\'s own assistant once', async () => {
  const text = { scenes: [{ beat: 'hook', act: 'You look into the camera.', say: 'Hör auf zu scrollen, wenn dein Morgen Chaos ist.' }, { beat: 'ask', act: 'You point at the camera.', say: 'Probier es einmal aus.' }], look: 'kitchen', lookWhy: 'Es geht um Frühstück' };
  /* 30 Dec 2026 (DECISIONS.md "the Creator Studio has no AI of its own"): their own assistant writes (tests/lib-own-ai.cjs). Before: Gemini. */
  const w = world({ text }), own1 = require('./lib-own-ai.cjs').ownAi(a => { w.prompts.push(a.prompt); return text; }), was = w.fetch; w.fetch = async (u, i) => (await own1.route(u, i)) || was(u, i);
  await withWorld('ai-media', w, async call0 => { const call = (who, b) => call0(who, Object.assign(own1.name(), b));
    const base = { action: 'remix_script', read: C.freeRead(), thing: { name: 'breakfast', none: true }, lang: 'de', n: 2 };
    const r = await call('session-lena', Object.assign({ mode: 'same', said: SAID }, base)); assert.equal(r.status, 200); assert.equal(r.j.same, true); assert.equal(r.j.scenes.length, 2);
    assert.equal(w.prompts.length, 1); assert.ok(w.prompts[0].includes(SAID)); assert.match(w.prompts[0], /Translate it faithfully into natural spoken German/);
    assert.equal((await call('session-lena', Object.assign({ mode: 'same', said: 'short' }, base))).status, 400, 'nothing to translate is refused before the AI is asked'); assert.equal(w.prompts.length, 1);
    const own = await call('session-lena', Object.assign({ src: SAID }, base)); assert.equal(own.status, 200); assert.equal(own.j.same, undefined); assert.ok(!w.prompts[1].includes('skip breakfast'), '"my own version": the video\'s words never reach the writer');
    /* the look in the picture request: a picture is only made on the person's own key now (30 Dec 2026) */
    const ok = await call('session-lena', pic({ refs: [IMG, IMG], wear: 'black hoodie, in my kitchen', wearPic: true })); assert.equal(ok.status, 503); assert.deepEqual(ok.j, { error: 'not_configured' }); assert.ok(!w.log.some(l => /generateContent/.test(l)));
    assert.equal((await call('session-lena', pic({ wearPic: true }))).status, 400, 'an announced clothes photo that is not there is refused before anything is taken');
  });
});

/* 29 Dec 2026, later (the hand-off, studio/handoff.js): a job no longer needs a connected assistant. It is queued at the tap and
   waits; the pass the person sends is how an assistant reaches it. Before: 409 no_link and nothing queued while nobody was
   connected ("a talking-video job needs a connected assistant"). A food job with the person's photo answers where it goes too. */
test('the bridge: a talking-video job waits without a connected assistant, answers where the two photos go, hands them to the assistant as links and removes them with the job', async () => {
  const w = world({ on: false }), body = Object.assign({ action: 'job_create' }, C.talkJob({ say: 'same', card: CARD, words: { transcript: SAID }, wear: 'black hoodie', wearPic: true, lang: 'en', n: 2 }));
  await withWorld('studio-mcp', w, async call => {
    let r = await call('session-lena', body); assert.equal(r.status, 200); assert.equal(r.j.ok, true); assert.equal(w.jobs.length, 1, 'nobody connected: the job is queued all the same and waits');
    assert.ok(!w.log.some(l => /studio_connect_state/.test(l)), 'the connection is not even asked');
    assert.equal(w.jobs[0].kind, 'talk_video'); assert.equal(w.jobs[0].payload.workflow, 'talk-like-this');
    assert.deepEqual(r.j.uploads.map(u => u.name), ['you.jpg', 'look.jpg']);
    for (const u of r.j.uploads) { assert.ok(u.url.startsWith(BASE + '/storage/v1/object/upload/sign/studio-assistant/' + LENA + '/' + r.j.id + '/in/' + u.name + '?token='), 'under the person\'s own folder, for this job only'); await fetch(u.url, { method: 'PUT', body: 'jpeg-bytes' }); }
    assert.equal((await call('session-lena', { action: 'job_create', kind: 'talk_video' })).status, 400); assert.equal((await call(null, body)).status, 401);
    const food = await call('session-lena', { action: 'job_create', title: 'Chicken bowl', steps: ['Chicken', 'Greens'], bite: false }); assert.equal(food.status, 200); assert.deepEqual(food.j.uploads, [], 'a food video without a photo is what it was'); assert.equal(w.jobs[1].kind, 'food_video');
    const plate = await call('session-lena', { action: 'job_create', kind: 'food_video', title: 'Chicken bowl', steps: ['Chicken', 'Greens'], bite: false, photo: true }); assert.equal(plate.status, 200); assert.deepEqual(plate.j.uploads.map(u => u.name), ['food.jpg'], 'with the person\'s own photo: where it goes');
    assert.ok(plate.j.uploads[0].url.startsWith(BASE + '/storage/v1/object/upload/sign/studio-assistant/' + LENA + '/' + plate.j.id + '/in/food.jpg?token=')); assert.deepEqual(w.jobs[2].payload.inputs, ['food.jpg']); /* 29 Dec 2026, late night (DECISIONS.md "Your face and your voice"): a job keeps what it is about; its rules, shots and person are written fresh whenever it is read (connect-core.js leanOf, fullOf), so a photo added or deleted later counts at once. Before: the rules were stored. */ assert.equal(w.jobs[2].payload.rules, undefined); assert.match(require('../studio/connect-core.js').jobItem(w.jobs[2]).payload.rules.join('\n'), /THE DISH is in inputs\/food\.jpg, the person\u2019s own photo/);
    assert.equal(Object.keys(w.files).length, 2); r = await call('session-lena', { action: 'job_delete', id: w.jobs[0].id }); assert.deepEqual(r.j, { ok: true }); assert.deepEqual(Object.keys(w.files), [], 'the person\'s photos go with the job');
  });
  assert.deepEqual(w.out, [], 'nothing is written to the log');
  /* in the source: the assistant's list gets the photos as links made new each time, and only the two known names */
  assert.match(FNC, /jobsList: async \(\) => withInputs\(uid, await jobsOf\(uid\)\),/); assert.match(FNC, /const url = await signedDownload\(uid \+ "\/" \+ j\.id \+ "\/in\/" \+ name\);/);
  /* 29 Dec 2026, later: three known names now (CC.JOB_INPUTS: the two of a talking video and food.jpg). Before: CC.TALK_INPUTS. */ assert.match(FNC, /filter\(\(n\) => CC\.JOB_INPUTS\.indexOf\(n\) >= 0\)\.slice\(0, CC\.JOB_INPUTS\.length\)/); assert.deepEqual(require('../studio/connect-core.js').JOB_INPUTS, ['you.jpg', 'look.jpg', 'food.jpg', 'place.jpg']); assert.match(FNC, /const kind = b\.kind === "talk_video" \? "talk_video" : "food_video";/);
  { const jc = FNC.slice(FNC.indexOf('if (b.action === "job_create") {'), FNC.indexOf('if (b.action === "pass_open") {')); assert.ok(jc.length > 300 && jc.length < 2500); /* 1 Jan 2027: and one line for the home a day is filmed in. Before: 2200 */      /* night: and one line for the place it is filmed in. Before: 1600. 30 Dec, later: a food video moves 15 of its seconds by itself. Before: 1900. */
    assert.doesNotMatch(jc, /studio_connect_state|no_link|st\?\.on/, 'no "connect first" in front of a job'); assert.match(jc, /if \(!payload\) return out\(req, 400, \{ error: "bad_request" \}\);\n[^\n]*\n\s+const made = await call\("studio_job_create", \{ p_uid: me\.uid, p_kind: kind, p_title: payload\.title, p_payload: CC\.leanOf\(payload\) \}\)/);
    assert.match(jc, /for \(const name of inputsOf\(\{ payload \}\)\) \{ const url = await signedUpload\(me\.uid \+ "\/" \+ made\.id \+ "\/in\/" \+ name\); if \(url\) uploads\.push\(\{ name, url \}\); \}/, 'either kind is answered where its photos go'); }
});

test('the SQL: one small table only the service role can touch; no user, no key and no provider\'s words in it', () => {
  assert.match(SQL, /create table if not exists public\.ai_maker_off \(\n  provider text primary key,\n  what text not null default 'all',\n  at timestamptz not null default now\(\),/);
  assert.match(SQL, /check \(provider in \('google', 'fal'\)\)/); assert.match(SQL, /check \(what in \('all', 'video'\)\)/);
  assert.match(SQL, /alter table public\.ai_maker_off enable row level security;/); assert.match(SQL, /revoke all on public\.ai_maker_off from public, anon, authenticated;/); assert.match(SQL, /grant select, insert, update, delete on public\.ai_maker_off to service_role;/);
  assert.doesNotMatch(SQL, /create policy|uid|user_id|security definer/i); assert.match(SQL, /Safe to run twice/);
  /* 30 Dec 2026: the server has no maker of its own whose "no" it could note, so it neither writes nor reads the table. Before: noteOff() after no_quota / no_model on the app's own key. */
  assert.doesNotMatch(FNM, /ai_maker_off|noteOff|recheck/);
});

/* ---------------- the room ---------------- */
test('no dead end: one tap on send goes to the way that works, and the bar shows that way before the tap', () => {
  const send = fnBody(UI, 'send');
  assert.match(send, /var rt = route\(\); if \(rt === 'none'\) return say\(t\('rNone'\)\); if \(rt === 'assistant'\) return sendAsst\(\);\n\s+if \(running\(\)\) return say\(t\('gOne'\)\);/, 'decided before anything else, so the app\'s own maker is not asked when it is known to be off');
  /* 29 Dec 2026, later (the hand-off, studio/handoff.js): with the hand-off there, "nobody connected" is no longer a dead end: the way
     is the assistant (the job waits and the person sends it). 'none' is only left when the hand-off file is missing. Before:
     return contOf() ? 'app' : C.routeOf({...}); */
  assert.match(fnBody(UI, 'route'), /if \(contOf\(\)\) return 'app'; if \(!mode && onlyHelper\(\)\) return 'assistant'; return C\.routeOf\(\{off: makerOff\(mode\), own: !!\(CR && CR\.own\), links: LINKS, first: HO\(\) \? 'assistant' : ''\}\);/);
  /* 29 Dec 2026, evening (front page, tests/studio-front-20261229.test.cjs): the assistant goes first; only the person's own key goes before it. */
  assert.equal(C.routeOf({first: 'assistant', off: false, own: false, links: 0}), 'assistant'); assert.equal(C.routeOf({first: 'assistant', own: true}), 'app'); assert.equal(C.routeOf({off: false}), 'app');
  assert.match(UI, /function HO\(\) \{ return W\.StudioHandoff \|\| null; \}/); assert.match(UI, /function hw\(k, fb\) \{ var h = HO\(\); return h \? h\.word\(k\) : t\(fb\); \}/);
  const off = fnBody(UI, 'makerOff');
  assert.match(off, /if \(CR && CR\.own\) return false;/); assert.match(off, /if \(NOKEY\) return true;/); assert.match(off, /if \(n && \(n\.what === 'all' \|\| !photo\)\) return true;/); assert.match(off, /C\.offOf\(\[x\], m\)/);
  assert.match(fnBody(UI, 'loadML'), /NOKEY = !!\(j && Array\.isArray\(j\.models\) && !j\.models\.length\); OFFSRV = j && Array\.isArray\(j\.off\) \? j\.off : \[\];/, 'an answer without a list is not "no key"');
  assert.match(fnBody(UI, 'stop'), /if \(C\.isOff\(d\.fail\) && !d\.own\) offSet\(d\.fail === 'offv' \? 'video' : 'all'\);/); assert.match(fnBody(UI, 'go'), /if \(d\.stage === 'done' && !d\.own\) offClear\(\);/);
  assert.match(fnBody(UI, 'open'), /loadLinks\(\); loadJobs\(\);/);
  const bar = fnBody(UI, 'barHTML'), none = bar.slice(bar.indexOf("if (rt === 'none')"), bar.indexOf("if (rt === 'assistant')")), asst = bar.slice(bar.indexOf("if (rt === 'assistant')"), bar.indexOf('var send ='));
  assert.match(none, /data-rx="connect">' \+ esc\(t\('rConnect'\)\)/); assert.match(none, /data-rx="filmSelf">' \+ esc\(t\('gFilm'\)\)/); assert.doesNotMatch(none, /data-rx="send"|rx-price/, 'nobody connected: no send that cannot work and no price');
  assert.match(asst, /data-rx="send" data-kb-send/); /* 29 Dec 2026, later (the hand-off): the button and the line under the bar take the hand-off's own words when it is there ("Send to {n}", hoT; "It costs no credits here...", hoSub) and the older words when it is not. Before: esc(t('rSendA')) and t('rAsst'). */ /* 31 Dec 2026: the button says the next missing step. Before: Send to {n}, beside a coin with a 0. */ assert.match(asst, /!faces\(\)\.length \? t\('bSelf'\) : !hasSay\(\) \? t\(mute\(\) \? 'bWriteT' : 'bWrite'\) : t\('bNext', \{n: helper\(\)\}\)/);
  assert.doesNotMatch(asst, /gFree|costFree/); assert.match(bar.slice(bar.indexOf('var price =')), /owner\(\) \? '<span class="rx-price is-free"/, '"Free" stays where it is free: the owner on the app\'s own maker');
  assert.match(fnBody(UI, 'routeHTML'), /r === 'assistant' \? '' : '<p class="rx-fine">' \+ esc\(t\('rNone'\)\)/);
  { const K = require('../studio/connect-core.js'), n = K.HELPER.name; assert.deepEqual(['en', 'de', 'es'].map(l => K.t('hoT', l, {n})), ['Give it to ' + n, 'An ' + n + ' geben', 'Dárselo a ' + n]); assert.match(K.t('hoSub', 'en', {n}), /You send it there yourself/); }
  assert.equal(C.t('rAsst', 'en'), 'Your assistant makes this one. It costs no credits here.'); assert.equal(C.t('rNone', 'en'), 'The app cannot make AI videos yet. Your own assistant can, or you film it yourself.');
});

test('a run the maker refused ends calm: no red line, no "Try again" that cannot work, the way that works as the one big button', () => {
  const way = fnBody(UI, 'wayHTML'), card = fnBody(UI, 'cardHTML');
  assert.doesNotMatch(way, /rx-err|data-rx="retry"|t\('retry'\)/); assert.match(way, /class="rx-now rx-calm"/);
  assert.match(way, /data-rx="toAsst"/); assert.match(way, /data-rx="connect">' \+ esc\(t\('rConnect'\)\)/); assert.match(way, /rt === 'assistant' && HO\(\) \? hw\('hoLeadJob', 'rAsst'\) : C\.isOff\(code\) \? t\(code === 'offv' \? 'fOffV' : 'rOff'\)/);
  assert.match(card, /way = !!code && rt !== 'app' && code !== 'few'/); assert.ok(card.indexOf('else if (way) o += wayHTML(d, code, rt);') < card.indexOf('else if (code)'), 'asked before the red line');
  assert.match(card, /rt = route\(d\.mode\)/); assert.match(fnBody(UI, 'actsHTML'), /chip\('film', t\('gFilm'\)\)/, '"Film it myself" stays under it');
  assert.match(fnBody(UI, 'recheckHTML'), /return owner\(\) && !HO\(\) \? /, 'only the owner can have switched it on'); assert.match(fnBody(UI, 'recheck'), /offClear\(\); NOKEY = false; LAST = ''; paint\(\); loadML\(true\);/);
  assert.match(fnBody(UI, 'loadML'), /call\(\{action: 'models', recheck: fresh === true \? true : undefined\}\)/);
  assert.equal(C.t('rOff', 'en'), 'The app’s own video maker is not switched on yet. Nothing was taken.');
  /* the preview: never an empty frame with a play sign */
  const box = fnBody(UI, 'boxHTML'); assert.match(box, /if \(bare\(d\)\) return '';/); assert.doesNotMatch(box, /IC\.play|IC\[/); assert.match(box, /<span class="rx-wait" aria-hidden="true">' \+ IC\.pic \+ '<\/span>/);
  assert.match(fnBody(UI, 'jobHTML'), /if \(ready\) o \+= '<div class="rx-box">'/, 'a video with the assistant has a frame only when the video is there');
});

test('sending to the assistant: the person\'s photo and the clothes photo go beside the job, and a photo that did not arrive takes the job back', () => {
  const sj = fnBody(UI, 'sendJob'), cs = fnBody(CX, 'jobSend');
  assert.match(sj, /c\.jobSend\(body, \{'you\.jpg': toBlob\(f, 'image\/jpeg'\), 'look\.jpg': look, 'place\.jpg': spot\}\)/); assert.match(sj, /if \(!look\) body\.wearPic = false; if \(!spot\) delete body\.placePic;/);   /* 30 Dec 2026 (DECISIONS.md "Copy a video in which nobody talks"): the photo of the place goes the same way. Before: without it */
  assert.ok(!/fetch\(/.test(UI), 'the room asks no server itself: the Connect file does');
  assert.match(cs, /return jobCreate\(body\)\.then/); assert.match(cs, /fetch\(u\.url, \{method: 'PUT', headers: \{'Content-Type': 'image\/jpeg', 'x-upsert': 'true'\}, body: files\[n\]\}\)/); assert.match(cs, /function \(\) \{ jobDelete\(j\.id\); throw new Error\('fail'\); \}/);
  assert.doesNotMatch(cs, /Authorization|apikey/, 'the address the server answered is the whole permission: no session goes to the file store');
  const sa = fnBody(UI, 'sendAsst');
  assert.match(sa, /if \(SENDING \|\| !gate\(\)\) return;\n\s+if \(!faces\(\)\.length\) \{ say\('', 'you'\); return pageYou\(\); \}/, '31 Dec 2026: the button says Add your selfie, so it opens that. Before: a red line'); /* 30 Dec 2026, later: the line that says what it uses is counted from the very body that is sent. Before: written inside sendAsst. */ assert.match(sa, /var body = bodyNow\(\);/); const bn = fnBody(UI, 'bodyNow'); assert.match(bn, /C\.talkJob\(\{text: c\.text, say: sayNow\(\), card: card,/); assert.match(bn, /make: mute\(\) \? 'video' : c\.mode, format: mute\(\) \? 'text' : ''/);
  assert.match(sa, /if \(!body\.like && C\.words\(body\.text\) < 2\) \{ say\(t\(mute\(\) \? 'needTs' : 'needIdea'\)\);/);
  const je = fnBody(UI, 'jobErr'); assert.match(je, /if \(m === 'no_link'\) \{ LINKS = 0; loadLinks\(true\); return t\('jNoLink'\); \}/); assert.match(je, /return t\(m === 'full' \? 'jFull' : 'jFail'\);/);
  assert.match(fnBody(UI, 'toAsst'), /if \(!made\(d\)\) dropDraft\(d\); jobSent\(r\);/); assert.match(fnBody(UI, 'loadJobs'), /j\.kind === 'talk_video'/);
  assert.match(fnBody(UI, 'loadJobs'), /if \(P\.get\('rx'\) && JOBS\.some\(function \(j\) \{ return !jobDone\(j\); \}\)\) jobT = setTimeout\(loadJobs, 30000\);/, 'asked again only while the page is open and something is still out');
  assert.match(fnBody(UI, 'stripHTML'), /data-rx="showJob" data-id="' \+ esc\(j\.id\)/); assert.match(fnBody(UI, 'jobDrop'), /if \(!twice\('jdrop:' \+ j\.id/, 'delete asks once more');
  assert.match(fnBody(UI, 'connect'), /c\.open\(\);/); assert.match(fnBody(UI, 'connect'), /loadLinks\(true\); loadJobs\(\);/);
  /* the three small helpers the Connect file gives the room open nothing */
  for (const n of ['links', 'jobList', 'jobDelete', 'jobSend', 'fileBlob']) assert.doesNotMatch(fnBody(CX, n), /P\.push|open\(\)|toast/, n);
  assert.match(fnBody(CX, 'links'), /if \(shut\(\)\) return Promise\.resolve\(0\);/); assert.match(fnBody(CX, 'links'), /Date\.now\(\) - LK\.at < 60000/);
});

test('the words question and the look in the composer: two choices and the box, a third slot, and what travels with a picture request', () => {
  const say = fnBody(UI, 'sayIn') /* 31 Dec 2026: sayHTML adds the language and "Sound like me" below it */;
  assert.match(say, /if \(!sayOn\(\)\) return contOf\(\) \|\| \(!mute\(\) && comp\(\)\.mode === 'photo'\) \? '' : /); assert.match(say, /role="radiogroup" aria-labelledby="rxSayQ"/); assert.match(say, /opt\('same', t\('saySame'\)\) \+ opt\('own', t\('sayOwn'\)\)/); assert.match(say, /role="radio" data-rx="sayMode"/);
  assert.match(fnBody(UI, 'sayOn'), /return !!likeCard\(\) && !contOf\(\) && \(mute\(\) \|\| comp\(\)\.mode === 'video'\);/); assert.match(fnBody(UI, 'sayNow'), /return C\.words\(c\.text\) > 0 \? 'typed' : sayOn\(\) && c\.say === 'same' && sayCan\(\) \? 'same' : 'own';/);
  assert.deepEqual(C.TX.saySame, ['The same words', 'Dieselben Worte', 'Las mismas palabras']); /* changed 31 Dec 2026: the language is chosen right below */ assert.deepEqual(C.TX.sayOwn, ['My own version', 'Meine eigene Version', 'Mi propia versión']);
  assert.match(fnBody(UI, 'comp'), /say: C\.sayMode\(o\.say\), wear: C\.line\(o\.wear, LIM\.wear\), wearPic: o\.wearPic === true,/);
  assert.match(fnBody(UI, 'optsHTML'), /spotSlot\(\) \+ wearSlot\(\)/, '31 Dec 2026: under More options'); assert.match(fnBody(UI, 'wearSlot'), /mini\('wear', /);
  const wh = fnBody(UI, 'wearHTML'); assert.match(wh, /<label class="rx-lab" for="rxWear">/); assert.match(wh, /maxlength="' \+ LIM\.wear \+ '"/); assert.match(wh, /ownPic\('wear:comp', c\.wearPic, 'wearPic', 'wearPicOut'/); assert.match(wh, /choice\('wearSelf', /); assert.match(wh, /choice\('wearLike', /); assert.match(wh, /primary\('wearOk', t\('lookDone'\)\)/);
  assert.match(fnBody(UI, 'wearOk'), /if \(v && !C\.wearOf\(v\)\) \{ if \(e\) e\.textContent = t\('lookBad'\); return; \}/); assert.match(fnBody(UI, 'wipe'), /del\('wear:' \+ id\);/);
  const mp = fnBody(UI, 'makePic'); assert.match(mp, /wear: d\.wear \|\| undefined, wearPic: clothes \? true : undefined\}\);/, 'sent only where there is one');
  const sc = fnBody(UI, 'script'); assert.match(sc, /var same = C\.words\(said\) >= LIM\.minWords;/); assert.match(sc, /src: same \? undefined : src, mode: same \? 'same' : undefined, said: same \? said : undefined\}/);
  assert.match(fnBody(UI, 'send'), /sayMode: card && sayNow\(\) === 'same' \? 'same' : undefined, wear: C\.wearOf\(c\.wear\) \|\| undefined, wearPic: c\.wearPic \|\| undefined\}\);/);
  const fs0 = fnBody(UI, 'filmSelf'); assert.match(fs0, /if \(C\.words\(sy\) < 2\) \{ say\(t\('filmNeed'\)\);/); assert.match(fs0, /d\.run = false;/); assert.match(fs0, /pageFilm\(d\);/); assert.doesNotMatch(fs0, /call\(|go\(d\)|start\(d\)/, 'filming it yourself asks no AI and spends nothing');
});

test('every new word is there in English, German and Spanish, in plain words, and the files carry new numbers', () => {
  const TECH = /\b(MCP|API|queue|billing|quota|provider|server|token|endpoint|JSON|upload)\b/i;
  const NAMES = ['edualc', 'tpgtahc', 'inimeg', 'ianepo', 'ciporhtna', 'tolipoc', 'ytixelprep', 'korg', 'lartsim', 'keespeed', 'esum', 'aknit'].map(s => s.split('').reverse().join(''));
  for (const k of NEW) {
    const v = C.TX[k]; assert.ok(Array.isArray(v) && v.length === 3 && v.every(x => typeof x === 'string' && x.trim()), k); assert.ok(UI.includes('\'' + k + '\''), 'a word nothing shows: ' + k);
    for (const x of v) { assert.ok(!TECH.test(x), k + ': ' + x); for (const n of NAMES) assert.ok(!x.toLowerCase().includes(n), k); assert.ok(!/—/.test(x), k); }
  }
  for (const f of [CC.talkJobOf.toString(), C.talkJob.toString(), C.samePrompt.toString(), fnBody(UI, 'sendJob'), fnBody(UI, 'jobHTML'), fnBody(CX, 'jobSend'), SQL]) for (const n of NAMES) assert.ok(!f.toLowerCase().includes(n), n.slice(0, 2) + '…');
  const block = CSS.slice(CSS.indexOf('/* 29 Dec 2026: the room that always has a way'));
  for (const c of ['.rx-say', '.rx-sayq', '.rx-opts', '.rx-opt', '.rx-route', '.rx-way', '.rx-wide', '.rx-calm', '.rx-jvid', '.rx-lab', '.rx-in', '.rx-wearpic', '.rx-recheck']) assert.ok(block.includes(c + '{') || block.includes(c + ' ') || block.includes(c + ',') || block.includes(c + '.') || block.includes(c + '['), c);
  assert.doesNotMatch(block, /#ffb4b4|#f[0-9a-f]{2}[0-9a-f]{0,3}\b.*err/i, 'a known state is never red'); assert.match(block, /\.rx-opt\{[^}]*min-height:44px/); assert.match(block, /\.rx-page \.rx-way\{[^}]*min-height:48px/);
  assert.match(block, /@media \(max-width:380px\)\{\n  \.rx-opts\{flex-direction:column/); assert.match(block, /@media \(max-height:700px\)/); assert.match(block, /\.rx-card\.rx-job>\.rx-side\{order:-1\}/);
  /* 29 Dec 2026, later (the hand-off, studio/handoff.js; the Studio's two main rows): remix-core.js and remix.js v=9 (the row's new
     name, the hand-off as the way when nobody is connected), connect-core.js and connect.js v=4 (the pass and its words), and the
     hand-off's own file. Before: v=8, v=8, v=3, v=3 and no handoff.js. remix.css is unchanged.
     29 Dec 2026, evening (DECISIONS.md "The assistant gets what the rules assume"): remix-core.js 11, remix.js 13, connect-core.js 8, handoff.js 7. */
  for (const tag of ['<link rel="stylesheet" href="remix.css?v=16">', '<script src="remix-core.js?v=23"></script>', '<script src="remix.js?v=24"></script>', '<script src="connect-core.js?v=43"></script>', '<script src="connect.js?v=16"></script>', '<script src="handoff.js?v=35"></script>']) assert.ok(HTML.includes(tag), tag);
  for (const tag of ['<link rel="stylesheet" href="remix.css?v=16">', '<script src="remix-core.js?v=23"></script>', '<script src="remix.js?v=24"></script>', '<script src="connect-core.js?v=43"></script>', '<script src="connect.js?v=16"></script>', '<script src="handoff.js?v=35"></script>']) assert.ok(HTML.includes(tag), tag);
});
