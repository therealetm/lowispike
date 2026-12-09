// 10 Dec 2026 (Emmanuel: "Why ... do we have a remote? We can just have the chat box be the interface, and you can just talk to the
// chatbot normally, and it makes sense of everything ... take B-roll 1 or B-roll 2 ... I think it's over 60 seconds. Turn it into 6
// seconds if you can, and give me something, and add something from the playlist ... I just saw this on my For You page. I've pasted the
// text below. Remix it ... If they're speaking in English, then we keep it there ... that remote should maybe be below the speaking
// bubble, because I want to more just be able to speak with my chatbots as I still see all the videos ... The interfaces need to look
// the same. The only difference is one is B-roll and one is spoken videos.").
// Studio > Clip and Studio > Spoken: one chat dock on top of both (studio/chat.js), the remote under it, the videos under that.
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path'), vm = require('vm');
const R = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const chat = R('studio/chat.js'), clip = R('studio/video-machine.js'), spoken = R('studio/spoken.js'), page = R('studio/index.html');
function load(L) {
  const ctx = { window: { STUDIO: { L: L || 'en' }, localStorage: { getItem: () => null, setItem: () => { } } }, document: { createElement: () => ({}) } };
  vm.createContext(ctx); vm.runInContext(chat, ctx); return ctx.window;
}
const W = load('en'), C = W.StudioChatCore;
const CTX = { kind: 'clip', lists: [{ id: 'p1', name: 'Text tweeters' }, { id: 'p2', name: 'FYP' }, { id: 'p3', name: 'Hooks' }], styles: [{ id: 's1', name: 'Calm' }, { id: 's2', name: 'Funny' }] };
const P = (s, c) => JSON.parse(JSON.stringify(C.parse(s, c || CTX)));

test('the owner\'s own sentence: B-roll 2, "over 60 seconds", "turn it into 6 seconds", a playlist by name, and something new', () => {
  const o = P('take B-roll 2, I think it\'s over 60 seconds. Turn it into 6 seconds if you can, and give me something, and add something from the playlist Text tweeters. Remake something from there based on the knowledge, so I can then post today.');
  assert.deepStrictEqual(o.rolls, [2]);
  assert.deepStrictEqual(o.cut, { lens: [6] }, 'the seconds named after the cut word win; the 60 was only how long it is');
  assert.strictEqual(o.list, 'p1'); assert.strictEqual(o.listName, 'Text tweeters'); assert.strictEqual(o.mode, 'write');
});
test('"use the swipe file ... pick a B-roll for me ... generate me different text on screens": the whole Swipe file, one B-roll picked, new texts', () => {
  const o = P('let\'s use the swipe file. Learn from all of the swipe files, all of them, and then pick a B-roll for me, and then generate me different text on screens.');
  assert.strictEqual(o.list, '*'); assert.strictEqual(o.pick, true); assert.strictEqual(o.mode, 'write');
  assert.strictEqual(o.cut, undefined); assert.strictEqual(o.rolls, undefined);
});
test('"the whole swipe file" never means "keep the video whole"', () => {
  const o = P('learn from the whole swipe file, pick a b-roll for me and give me different texts');
  assert.strictEqual(o.cut, undefined); assert.strictEqual(o.list, '*'); assert.strictEqual(o.mode, 'write');
  assert.strictEqual(P('lerne vom ganzen swipe file und gib mir neue texte').cut, undefined);
  assert.strictEqual(P('usa todo el swipe file y dame textos nuevos').cut, undefined);
  assert.deepStrictEqual(P('use the whole swipe file and keep b-roll 1 whole').cut, { whole: true }, 'and a real "whole" beside it still counts');
});
test('"now pick one from the FYP": writes from that playlist', () => {
  const o = P('Now pick one from the FYP'); assert.strictEqual(o.list, 'p2'); assert.strictEqual(o.mode, 'write');
});
test('"it\'s a new day, generate text" and "just give me something": new texts, nothing else touched', () => {
  for (const s of ['it\'s a new day, generate text', 'just give me something, think of something', 'new texts', 'surprise me']) {
    const o = P(s); assert.strictEqual(o.mode, 'write', s); assert.strictEqual(o.cut, undefined, s); assert.strictEqual(o.list, undefined, s); assert.strictEqual(o.rolls, undefined, s);
  }
});
test('"I just saw this on my For You page. I\'ve pasted the text below. Remix it": the pasted lines are the text, the sentence is the ask', () => {
  const o = P('I just saw this on my For You page. I\'ve pasted the text below. Remix it\nnobody tells you that the hardest part of eating well is the first ten minutes after work');
  assert.strictEqual(o.mode, 'remix'); assert.strictEqual(o.paste, 'nobody tells you that the hardest part of eating well is the first ten minutes after work');
  assert.strictEqual(o.wish, undefined, 'the filler around the paste is not sent along as a wish');
});
test('a long B-roll posted whole: "keep it whole", "uncut", "a 60-second video"', () => {
  assert.deepStrictEqual(P('keep b-roll 1 whole and write a text').cut, { whole: true });
  assert.deepStrictEqual(P('post b-roll 1 uncut').cut, { whole: true });
  const o = P('I want to post the 60 seconds of it and just slap on a text');
  assert.deepStrictEqual(o.cut, { whole: true }); assert.strictEqual(o.dur, 60); assert.strictEqual(o.mode, 'use'); assert.strictEqual(o.need, 'text', 'the text itself is asked for next');
  assert.deepStrictEqual(P('here\'s a 60-second video').cut, { whole: true });
});
test('other seconds: one length, several in turn, "each", and back to the usual cut', () => {
  assert.deepStrictEqual(P('cut it into 6 seconds').cut, { lens: [6] });
  assert.deepStrictEqual(P('cut b-roll 1 into 5, 8 and 13 seconds').cut, { lens: [5, 8, 13] });
  assert.deepStrictEqual(P('10 seconds each').cut, { lens: [10] });
  assert.deepStrictEqual(P('make 4 second clips').cut, { lens: [4] });
  assert.deepStrictEqual(P('cut like before').cut, { mixed: true }); assert.deepStrictEqual(P('mixed cut again').cut, { mixed: true });
  assert.strictEqual(P('cut it into 2 seconds').cut, undefined, 'under 3 s is no video');
});
test('which B-rolls: all, by number, several, the first so many, one picked', () => {
  assert.strictEqual(P('I want all my B-roll').rolls, 'all');
  assert.deepStrictEqual(P('B-roll 1, 2 and 4: new texts').rolls, [1, 2, 4]);
  assert.deepStrictEqual(P('the second b-roll').rolls, [2]); assert.deepStrictEqual(P('the last b-roll').rolls, [-1]);
  assert.strictEqual(P('new texts for 3 b-rolls').rollsN, 3);
  assert.strictEqual(P('pick a b-roll for me').pick, true);
});
test('how many: "5 videos", "3 hooks", "6 new ones"', () => {
  assert.strictEqual(P('I want 5 videos').count, 5); assert.strictEqual(P('I want 5 videos').mode, 'write');
  assert.strictEqual(P('give me 3 hooks').count, 3); assert.strictEqual(P('give me 3 hooks').list, undefined, '"hooks" is the word, not the playlist "Hooks"');
  assert.strictEqual(P('can you write me 6 new ones?').count, 6);
  const o = P('3 texts about my morning routine'); assert.strictEqual(o.count, 3); assert.strictEqual(o.mode, 'write'); assert.match(o.wish, /morning routine/);
  assert.strictEqual(P('give me 40 texts').count, 12, 'never more than a dozen at once');
});
test('your own text, exactly as written: after a colon, under the sentence, in quotes; on all B-rolls, one video, or one part', () => {
  let o = P('put this on all b-rolls: you do not need a new plan you need a calmer evening');
  assert.strictEqual(o.mode, 'use'); assert.strictEqual(o.paste, 'you do not need a new plan you need a calmer evening'); assert.strictEqual(o.rolls, 'all'); assert.strictEqual(o.where, 'all');
  o = P('put this on b-roll 2\nstop cutting carbs. start cutting excuses.');
  assert.strictEqual(o.mode, 'use'); assert.deepStrictEqual(o.rolls, [2]); assert.strictEqual(o.paste, 'stop cutting carbs. start cutting excuses.');
  o = P('"stop cutting carbs. start cutting excuses." put it on one video');
  assert.strictEqual(o.mode, 'use'); assert.strictEqual(o.where, 'one');
  o = P('use this on part 3: stop cutting carbs. start cutting excuses.');
  assert.strictEqual(o.mode, 'use'); assert.deepStrictEqual(o.where, [3]);
  o = P('use my own text'); assert.strictEqual(o.mode, 'use'); assert.strictEqual(o.need, 'text');
  o = P('remix a text'); assert.strictEqual(o.mode, 'remix'); assert.strictEqual(o.need, 'text');
});
test('a text that is only pasted is asked about, never guessed: a tweet with words like "something" or "new" in it too', () => {
  for (const s of ['stop cutting carbs. start cutting excuses.', 'give yourself something to look forward to every morning', 'something new every day keeps me going for a very long time',
    'nobody tells you that the hardest part\nis the first ten minutes after work']) {
    const o = P(s); assert.ok(o.ask, s); assert.strictEqual(o.mode, undefined, s); assert.ok(o.paste, s);
  }
  assert.strictEqual(P('nobody tells you that the hardest part\nis the first ten minutes after work').ask, 'paste');
  assert.strictEqual(P('stop cutting carbs. start cutting excuses.').ask, 'line');
});
test('a wish about the wording rides along; an ask made only of commands does not', () => {
  for (const s of ['make them funnier', 'make them funny', 'more direct please', 'less salesy', 'write about how hard mornings are when you skip dinner', 'protein breakfast', 'I want texts about sleep']) {
    const o = P(s); assert.strictEqual(o.mode, 'write', s); assert.strictEqual(o.wish, s, s);
  }
  for (const s of ['new texts', 'just give me something, think of something', 'it\'s a new day, generate text', 'I want 5 videos', 'Now pick one from the FYP', 'write them in spanish', 'can you write me 6 new ones?'])
    assert.strictEqual(P(s).wish, undefined, s);
  assert.strictEqual(P('make them funny').style, undefined, 'a style is only switched when it is named as a style');
  assert.strictEqual(P('style calm').style, 's1'); assert.strictEqual(P('use the calm voice').style, 's1');
});
test('the remote by words: size, place, middle, look; and it writes nothing new', () => {
  let o = P('move the text up and make it bigger'); assert.strictEqual(o.size, 2); assert.deepStrictEqual(o.move, { dx: 0, dy: -1 }); assert.strictEqual(o.mode, undefined);
  o = P('make it bigger'); assert.strictEqual(o.size, 2); assert.strictEqual(o.mode, undefined);
  assert.strictEqual(P('much smaller').size, -4); assert.strictEqual(P('big').size, 2); assert.strictEqual(P('size 30').sizeTo, 30);
  assert.deepStrictEqual(P('a bit more to the left').move, { dx: -1, dy: 0 }); assert.strictEqual(P('a bit more to the left').mode, undefined);
  assert.deepStrictEqual(P('a little higher please').move, { dx: 0, dy: -1 });
  assert.strictEqual(P('center the text').center, true); assert.strictEqual(P('put it in the middle').center, true);
  assert.strictEqual(P('make it plain').look, 'plain'); assert.strictEqual(P('with a box').look, 'box');
  assert.strictEqual(P('do it right now').move, undefined, '"right now" is not a direction');
});
test('playlist, Swipe file, Inspo; and the language by its name', () => {
  assert.strictEqual(P('use the playlist hooks').list, 'p3'); assert.strictEqual(P('the hooks playlist').list, 'p3'); assert.strictEqual(P('FYP').list, 'p2');
  assert.strictEqual(P('swipe file').list, '*'); assert.strictEqual(P('use my inspo again').list, '');
  assert.strictEqual(P('in english').lang, 'en'); assert.strictEqual(P('switch to german').lang, 'de'); assert.strictEqual(P('write them in spanish').lang, 'es'); assert.strictEqual(P('write them in spanish').mode, 'write');
  assert.strictEqual(P('my german friend said eat slower and it changed everything for me').lang, undefined, 'a language is only switched when asked');
});
test('German: schneiden, ganz lassen, neue Texte, umschreiben, Playlist, Sprache, Fernbedienung', () => {
  assert.deepStrictEqual(P('schneide b-roll 2 in 6 sekunden').cut, { lens: [6] }); assert.deepStrictEqual(P('schneide b-roll 2 in 6 sekunden').rolls, [2]);
  assert.deepStrictEqual(P('lass b-roll 1 ganz').cut, { whole: true }); assert.deepStrictEqual(P('alle b-rolls ganz lassen').cut, { whole: true }); assert.strictEqual(P('alle b-rolls ganz lassen').rolls, 'all');
  assert.strictEqual(P('ganz oben').cut, undefined, '"ganz oben" is a place, not "whole"'); assert.deepStrictEqual(P('ganz oben').move, { dx: 0, dy: -1 });
  assert.strictEqual(P('neue texte').mode, 'write'); assert.strictEqual(P('gib mir irgendwas').mode, 'write');
  const o = P('schreib das um: ich habe aufgehört mein frühstück zu überspringen und plötzlich war mein nachmittag leichter');
  assert.strictEqual(o.mode, 'remix'); assert.match(o.paste, /^ich habe aufgehört/); assert.strictEqual(o.wish, undefined);
  assert.strictEqual(P('nimm die playlist Text tweeters und schreib neue texte').list, 'p1');
  assert.strictEqual(P('auf deutsch').lang, 'de'); assert.strictEqual(P('größer').size, 2); assert.strictEqual(P('mach den text ganz groß').size, 2); assert.strictEqual(P('mach den text ganz groß').mode, undefined);
  assert.deepStrictEqual(P('schieb den text nach oben').move, { dx: 0, dy: -1 }); assert.deepStrictEqual(P('weiter nach rechts').move, { dx: 1, dy: 0 });
  assert.strictEqual(P('mach sie lustiger').wish, 'mach sie lustiger'); assert.strictEqual(P('rückgängig').undo, true); assert.strictEqual(P('hilfe').help, true);
});
test('Spanish: cortar, entero, textos nuevos, reescribir, idioma, mando', () => {
  assert.deepStrictEqual(P('corta el b-roll 2 en 6 segundos').cut, { lens: [6] }); assert.deepStrictEqual(P('deja el b-roll 1 entero').cut, { whole: true });
  assert.strictEqual(P('textos nuevos').mode, 'write'); assert.strictEqual(P('dame algo').mode, 'write');
  const o = P('reescribe esto: dejé de saltarme el desayuno y de repente mis tardes fueron más fáciles');
  assert.strictEqual(o.mode, 'remix'); assert.match(o.paste, /^dejé de saltarme/); assert.strictEqual(o.wish, undefined);
  assert.strictEqual(P('en español').lang, 'es'); assert.strictEqual(P('más grande').size, 2); assert.deepStrictEqual(P('sube el texto').move, { dx: 0, dy: -1 }); assert.deepStrictEqual(P('más arriba').move, { dx: 0, dy: -1 });
  assert.strictEqual(P('deshacer').undo, true); assert.strictEqual(P('ayuda').help, true);
});
test('undo, help, a question nobody can act on, and an empty line', () => {
  assert.strictEqual(P('undo').undo, true); assert.strictEqual(P('what can I say?').help, true); assert.strictEqual(P('is this any good?').help, true);
  assert.deepStrictEqual(P('   '), { say: '', paste: '' }); assert.strictEqual(P('make the videos').make, true);
});
test('the language of a pasted text is read from the text itself (a remix stays in it)', () => {
  assert.strictEqual(C.langOf('nobody tells you that the hardest part of eating well is the first ten minutes after work'), 'en');
  assert.strictEqual(C.langOf('Ich habe aufgehört, mein Frühstück zu überspringen, und plötzlich war mein Nachmittag nicht mehr so schwer'), 'de');
  assert.strictEqual(C.langOf('Dejé de saltarme el desayuno y de repente mis tardes fueron más fáciles para mí'), 'es');
  assert.strictEqual(C.langOf('ok'), '', 'too little to tell: the screen keeps its own language');
  assert.match(clip, /var rmx = it\.mode === 'remix' && !!it\.paste, lg = rmx \? \(C\.core\.langOf\(it\.paste\) \|\| st\.lang\) : st\.lang;/);
  assert.match(spoken, /var rmx = it\.mode === 'remix' && !!it\.paste, lg = rmx \? \(C\.core\.langOf\(it\.paste\) \|\| SL\(\)\) : SL\(\), l2 = texts\(\);/);
});
test('what the AI is told: the text to remix (never the same text back), or today\'s request, on top of the creator\'s brief', () => {
  const bio = 'MY VOICE: calm, dry, first person.';
  const r = C.brief(bio, { mode: 'remix', paste: 'eat like someone you love is watching', say: 'make it shorter' });
  assert.match(r, /^TODAY'S JOB \(do this before everything else\): remix ONE text\./); assert.match(r, /<<<\neat like someone you love is watching\n>>>/);
  assert.match(r, /so it is not the same text/); assert.match(r, /Keep the language of the original\./); assert.match(r, /I also said: make it shorter/); assert.ok(r.endsWith(bio));
  const w = C.brief(bio, { mode: 'write', say: 'more about slow mornings' });
  assert.match(w, /^TODAY'S REQUEST, in my own words/); assert.match(w, /ignore the parts about app settings such as B-roll numbers, seconds, playlists or counts/); assert.ok(w.endsWith(bio));
  assert.strictEqual(C.brief(bio, { mode: 'write', say: '' }), bio, 'nothing said: the brief as it is'); assert.strictEqual(C.brief(bio, null), bio);
  assert.ok(C.brief('x'.repeat(4000), { mode: 'write', say: 'hello there' }).length <= 3000, 'never longer than the server takes');
  assert.ok(C.brief(bio, { mode: 'remix', paste: 'y'.repeat(5000) }).length <= 3000);
});
test('a remix is sized like the pasted text (the AI sizes a text by seconds)', () => {
  assert.strictEqual(C.secFor('eat slow'), 3); assert.strictEqual(C.secFor('nobody tells you that the hardest part of eating well is the first ten minutes after work'), 8);
  assert.strictEqual(C.secFor(Array(200).fill('word').join(' ')), 21);
  assert.match(clip, /var secOf = function \(c\) \{ return wish && wish\.sec \? wish\.sec : c\.sec > 21 \? 13 : c\.sec; \};/, 'a whole B-roll of a minute still gets a text that reads in seconds');
});
test('the chat never talks to the server on its own: writing is the screens\' own AI request, with the wish riding along', () => {
  assert.doesNotMatch(chat, /fetch\(|S\.ai\(|XMLHttpRequest|supabase/);
  assert.match(clip, /if \(wish && W\.StudioChat\) bio = StudioChat\.core\.brief\(bio, wish\);/);
  assert.match(spoken, /if \(wish && W\.StudioChat\) bio = StudioChat\.core\.brief\(bio, wish\);/);
  /* changed 9 Dec 2026 (one profile, DECISIONS.md "9 Dec 2026: the Studio is one profile"): the payload is built first (remix or classic), then sent */ assert.match(clip, /return S\.ai\(pay\)/); assert.match(clip, /action: 'captions', mode: 'remix'/); assert.match(spoken, /action: 'spoken'/);
  assert.match(clip, /if \(rmx\) one = true;/, 'versions of one text keep its point of view');
});
test('every line of the chat exists in English, German and Spanish; the screens only use lines that exist', () => {
  const T = W.StudioChat._T; let n = 0;
  for (const k of Object.keys(T)) { if (k === 'L') { for (const l of ['en', 'de', 'es']) { assert.strictEqual(T.L[l].length, 3); T.L[l].forEach(x => assert.ok(x)); } continue; }
    assert.strictEqual(T[k].length, 3, k); T[k].forEach(x => assert.ok(typeof x === 'string' && x.trim(), k)); n++; }
  assert.ok(n >= 60);
  for (const src of [clip, spoken]) { const used = new Set(); src.replace(/\bc\('([A-Za-z0-9]+)'/g, (_m, k) => (used.add(k), '')); assert.ok(used.size >= 10); for (const k of used) assert.ok(T[k], 'missing chat line: ' + k); }
  const de = load('de').StudioChat, es = load('es').StudioChat;
  assert.strictEqual(W.StudioChat.t('rCut', { n: 2, k: 11, s: 6 }), 'B-roll 2 is now 11 parts of 6 s.');
  assert.strictEqual(de.t('rCut', { n: 2, k: 11, s: 6 }), 'B-Roll 2 hat jetzt 11 Teile mit 6 s.'); assert.strictEqual(es.t('rCut', { n: 2, k: 11, s: 6 }), 'El B-roll 2 tiene ahora 11 partes de 6 s.');
  assert.strictEqual(de.langName('en'), 'Englisch'); assert.strictEqual(es.langName('de'), 'alemán');
});
test('one dock for both screens: placed above the screen\'s own box, the remote under the speaking bubble, the same in Clip and Spoken', () => {
  assert.match(chat, /function place\(kind, host, api\) \{/); assert.match(chat, /host\.parentNode\.insertBefore\(d\.el, host\);/);
  assert.match(chat, /'<div class="sc-tips" role="group"><\/div><div class="sc-rem"><\/div>'/, 'the remote is the last thing in the dock, under the line you type in');
  /* changed 9 Dec 2026 (one profile, DECISIONS.md "9 Dec 2026: the Studio is one profile"): the chat is its own page behind the small AI chat button; the same dock is placed there */ assert.match(clip, /StudioChat\.place\('clip', D\.getElementById\('oneChatHost'\), CHAT\);/); assert.match(spoken, /if \(!ONE && W\.StudioChat && StudioChat\.place\) \{ StudioChat\.place\('spoken', host, CHAT\); host\.__dock = 1; \}/);
  /* changed 9 Dec 2026 (one profile, DECISIONS.md "9 Dec 2026: the Studio is one profile"): size, place and language are the fixed strip under the bio (#oneStrip), not a remote under the bubble */ assert.match(clip, /id="oneStrip"|getElementById\('oneStrip'\)/); assert.match(spoken, /if \(DOCK\(\)\) StudioChat\.remote\('spoken', allRemoteHTML\(\)\);/);
  assert.doesNotMatch(clip, /remoteHTML\(/, 'one strip, no second remote');
  assert.match(spoken, /\(DOCK\(\) \? '' : allRemoteHTML\(\)\) \+/);
  /* the same remote in both: size and place of all texts */
  for (const k of ['class="vm-all"', 'class="vm-asz"', 'class="vm-joy"']) assert.ok(spoken.includes(k), k); for (const k of ['class="tt-sz"', 'class="tt-mv"', 'class="tt-lg"']) assert.ok(clip.includes(k), k);
  assert.match(page, /<script src="chat\.js\?v=\d+"><\/script>\s*\n?\s*<script src="spoken-edit\.js/, 'loaded before the screens that use it');
});
test('the dock holds on to the top while you scroll, grows small there, and nothing on the page jumps', () => {
  assert.match(page, /\.sc-dock\{position:sticky;top:calc\(env\(safe-area-inset-top,0px\) \+ 6px\);z-index:6;/);
  assert.match(page, /\.sc-dock\.mini \.sc-tips\{display:none\}/);
  assert.match(chat, /if \(mini\) \{ var h = tips\.getBoundingClientRect\(\)\.height; d\.el\.classList\.add\('mini'\); d\.el\.style\.marginBottom = Math\.round\(8 \+ h\) \+ 'px'; \}/, 'the room the asks took stays as empty space');
  assert.match(chat, /new W\.IntersectionObserver\(function \(\) \{ d\.stuck = stuckNow\(d\); fit\(d\); \}/);
  assert.match(chat, /var mini = !!\(d\.stuck && !d\.focus\);/, 'a tap into the line brings the ready-made asks back');
  assert.match(chat, /el\.addEventListener\('focusout', function \(\) \{ clearTimeout\(d\.ft\); d\.ft = setTimeout\(function \(\) \{ d\.focus = !!\(D\.activeElement && el\.contains\(D\.activeElement\)\); fit\(d\); \}, 300\); \}\);/, 'leaving the line waits a moment, so a tap on an ask still lands');
  assert.match(chat, /behavior: calm \? 'auto' : 'smooth'/, 'reduced motion: no smooth scrolling'); assert.match(page, /@media \(prefers-reduced-motion:reduce\)\{\.sc-bot\.on\{animation:none\}\.sc-dock\.hear \.sc-in textarea\{animation:none\}\}/);
  /* the action bar (New texts | Make / Save) is laid out last, so it stays at the bottom of the screen while the videos scroll */
  assert.match(page, /\.vm-prof > \.vm-acts:not\(\.vm-st-acts\),\.sp-prof > \.sp-acts\{order:99\}/);
});
test('Undo sits beside the answer (in reach while scrolling), outside the part a screen reader reads out; the chat keeps one way back', () => {
  assert.match(chat, /'<div class="sc-hd"><\/div><div class="sc-say" role="status" aria-live="polite"><\/div><div class="sc-ask" hidden><\/div>'/);
  assert.match(chat, /\(d\.undo && !d\.busy \? '<button type="button" class="sc-undo" data-sc="undo">↩ ' \+ esc\(t\('undo'\)\) \+ '<\/button>' : ''\);/);
  assert.match(page, /\.sc-undo::after\{content:"";position:absolute;inset:-7px -4px\}/, 'a finger-sized target');
  assert.match(clip, /var before = \{cuts: JSON\.stringify\(st\.cuts\), sel: st\.sel, pl: st\.pl, lang: st\.lang, pref: JSON\.stringify\(st\.pref\),/);
  assert.match(spoken, /var before = \{sp: JSON\.stringify\(texts\(\)\), pl: A\.spPl \|\| '', lang: A\.spLang \|\| '', pos: JSON\.stringify\(A\.spPos \|\| null\),/);
  assert.match(spoken, /if \(!A \|\| A\.id !== before\.acc\) return;/, 'Undo never writes into another account');
});
test('typing: Enter sends, Shift+Enter is a new line, a second ask while it writes waits; what you type is escaped', () => {
  assert.match(chat, /if \(e\.key === 'Enter' && !e\.shiftKey && !e\.isComposing\) \{ e\.preventDefault\(\); send\(d\); \}/);
  assert.match(chat, /if \(d\.busy\) \{ d\.say = t\('busy'\); return paint\(d\); \}/);
  assert.match(chat, /esc\(d\.mine\.replace\(\/\\s\+\/g, ' '\)\.slice\(0, 140\)\)/); assert.match(chat, /esc\(d\.say \|\| d\.hi\)/);
  assert.match(chat, /maxlength="2400" enterkeyhint="send"/); assert.match(page, /\.sc-in textarea\{[^}]*font-size:16px/, '16 px: the iPhone does not zoom in on the line');
});
test('the remote can be folded away and the choice is kept on this phone only', () => {
  assert.match(chat, /var RKEY = 'lowi\.studio\.chat\.remote';/); assert.match(chat, /W\.localStorage\.setItem\(RKEY, d\.open \? '1' : '0'\)/);
  assert.match(chat, /b\.setAttribute\('aria-expanded', String\(has && d\.open\)\); box\.hidden = !has \|\| !d\.open;/);
});
test('Spoken keeps its camera remote: the two remotes have their own names (a second "remoteHTML" once replaced the first)', () => {
  for (const [name, src] of [['chat.js', chat], ['video-machine.js', clip], ['spoken.js', spoken], ['accounts.js', R('studio/accounts.js')]]) {
    const seen = {}, twice = []; src.replace(/^ {2}function ([A-Za-z0-9_$]+)\(/gm, (_m, f) => { if (seen[f]) twice.push(f); seen[f] = 1; return ''; });
    assert.deepStrictEqual(twice, [], name + ': a function is declared twice, the later one silently wins');
  }
  assert.match(spoken, /function allRemoteHTML\(\) \{ var P = POS\(\);/); assert.match(spoken, /\(R\.remote && idle \? remoteHTML\(\) : ''\) \+ notesHTML\(\)/);
});
test('Spoken: your own text becomes one video (a free place, or one not filmed yet), thumbnails and Save image stay', () => {
  assert.match(spoken, /if \(k >= 0\) \{ seen\(l\[k\]\.text\);[^\n]*lines\.push\(c\('rPutSwap'\)\); \} else \{ l\.push\(nw\); lines\.push\(c\('rPutNew'\)\); \}/);
  assert.match(spoken, /var free = function \(x\) \{ return !x\.done && !takeOf\(x\.id\); \};/, 'a filmed video is never replaced');
  assert.match(spoken, /if \(it\.cut \|\| it\.rolls \|\| it\.rollsN \|\| it\.pick\) lines\.push\(c\('rClipOnly'\)\);/);
  assert.match(spoken, /<input type="file" accept="image\/\*" hidden id="spFileP">/); assert.match(spoken, /data-sp="saveimg"/);
});

/* ---------- Clip: whole or cut into other seconds (studio/video-machine.js plan / recut) ---------- */
const vctx = { window: {}, document: {} }; vctx.window.STUDIO = { L: 'en', esc: s => s }; vm.createContext(vctx); vm.runInContext(clip, vctx);
const V = vctx.window.StudioVMCore, secs = (d, o) => JSON.parse(JSON.stringify(V.plan(d, o))).map(x => x.sec);
test('a B-roll kept whole is one video from start to end, up to two minutes', () => {
  const p = JSON.parse(JSON.stringify(V.plan(64, { whole: true })));
  assert.strictEqual(p.length, 1); assert.strictEqual(p[0].start, 0); assert.strictEqual(p[0].end, 64); assert.strictEqual(p[0].sec, 64); assert.strictEqual(p[0].style, 'general');
  assert.strictEqual(V.WHOLE, 120); assert.strictEqual(V.plan(200, { whole: true })[0].end, 120, 'a very long one keeps its first two minutes');
  assert.strictEqual(V.plan(1, { whole: true }).length, 0);
});
test('cut into the seconds you name: one length, several in turn, a real rest kept as a last shorter part', () => {
  assert.deepStrictEqual(secs(64, { lens: [6] }), [6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 4], 'the owner\'s case: 64 s into 6 s');
  assert.deepStrictEqual(secs(20, { lens: [6] }), [6, 6, 6], 'a rest of 2 s is no video');
  assert.deepStrictEqual(secs(30, { lens: [5, 8, 13] }), [5, 8, 13, 4]);
  assert.deepStrictEqual(secs(60, { lens: [5, 8, 13] }), [5, 8, 13, 5, 8, 13, 5]);
  assert.deepStrictEqual(secs(4, { lens: [10] }), [4], 'shorter than one part: the video as it is');
  assert.deepStrictEqual(secs(30, { lens: [1] }), Array(10).fill(3), 'never under 3 s'); assert.deepStrictEqual(secs(200, { lens: [100] }), [60, 60, 60], 'never over 60 s');
  const p = JSON.parse(JSON.stringify(V.plan(64, { lens: [6] }))); assert.strictEqual(p[1].start, 6); assert.strictEqual(p[10].start, 60); assert.strictEqual(p[10].end, 64);
  p.forEach((x, i) => { if (i) assert.strictEqual(x.start, p[i - 1].end, 'no gap, no overlap'); });
});
test('asked for nothing, a B-roll is cut as before (8 / 13 / 5 / 21)', () => {
  assert.deepStrictEqual(secs(60), [8, 13, 5, 21, 8, 5]); assert.deepStrictEqual(secs(60, {}), [8, 13, 5, 21, 8, 5]); assert.deepStrictEqual(secs(60, { lens: [] }), [8, 13, 5, 21, 8, 5]);
});
test('cutting again starts the parts empty in your size and place and drops what was made from the old parts; saved videos stay', () => {
  assert.match(clip, /var next = plan\(r\.dur, opt && \(opt\.whole \|\| opt\.lens\) \? opt : undefined\)\.map\(dress\); if \(!next\.length\) return null;/);
  assert.match(clip, /st\.cuts\[id\] = next; JOBS = JOBS\.filter\(function \(j\) \{ return j\.r !== id; \}\);/); assert.match(clip, /MADE\[id\] = \{\}; mDelRoll\(id\);/);
  assert.doesNotMatch(clip.slice(clip.indexOf('function recut('), clip.indexOf('function recut(') + 900), /st\.used\s*=/, 'the ✓ Used folder is never touched by a new cut');
  assert.match(clip, /function dress\(c\) \{ return Object\.assign\(c, \{text: '', x: st\.pref\.x, y: st\.pref\.y, size: st\.pref\.size, look: st\.pref\.look\}/);
});
test('Clip does one ask in a fixed order and says what really happened: B-rolls, cut, source, remote, then the text', () => {
  const body = clip.slice(clip.indexOf('function chatRun(it) {'), clip.indexOf('function chatMake() {'));
  const order = ['/* which B-rolls */', '/* whole, or cut into other seconds */', '/* what it learns from, the style, the language */', '/* the remote, by words', 'if (it.mode === \'use\' && it.paste) {', 'if (it.mode === \'write\' || it.mode === \'remix\') {'];
  let at = -1; for (const k of order) { const i = body.indexOf(k); assert.ok(i > at, k); at = i; }
  assert.match(body, /if \(!rolls\.length\) return Promise\.resolve\(\{lines: \[c\('noRolls'\)\]\}\);/); assert.match(body, /lines\.push\(c\('noRoll', \{n: n, m: rolls\.length\}\)\)/);
  assert.match(body, /if \(x\.text && x\.text !== txt\) seen\(x\.text\); x\.text = txt;/, 'your own text goes on exactly as written');
  assert.match(body, /if \(total\.made < total\.want\) lines\.push\(c\('rFew', \{m: total\.want - total\.made\}\)\);/, 'fewer came back than asked: it says so');
  /* updated 9 Dec 2026 (one profile): without a login the chat says in plain words why (aiMember), not only "I stopped there" */
  assert.match(body, /var why = \/\^\(members_only\|sign_in\)\$\/\.test\(total\.err\) \? t\('aiMember'\) : st\.aiNote \|\| c\('rStop'\);/);
});
test('the whole Swipe file can be what it learns from, in Clip and in Spoken (asked for in the chat, or picked in Settings)', () => {
  assert.match(clip, /else if \(st\.pl === '\*'\) \(S\.sw\(\) \|\| \[\]\)\.forEach\(function \(x\) \{ ids\[x\.id\] = 1; \}\);/);
  /* changed 9 Dec 2026 (one profile, DECISIONS.md "9 Dec 2026: the Studio is one profile"): the pills are built by one helper on the Texts and style page */ assert.match(clip, /pl\('\*', t\('swAll'\), \(S\.sw\(\) \|\| \[\]\)\.length\)/); assert.match(clip, /data-vm="pl" data-id="' \+ esc\(id\)/); assert.match(spoken, /data-sp="sppl" data-id="\*"/);
  assert.match(spoken, /if \(pl === '\*' && W\.StudioAcc\.examplesOf\) return W\.StudioAcc\.examplesOf\(A, S\.sw\(\) \|\| \[\], 120, 400, 200\);/);
  assert.match(spoken, /if \(pl && pl !== '\*' && !pls\.some\(function \(q\) \{ return q\.id === pl; \}\)\) pl = '';/, 'the star is not a playlist that went missing');
  for (const src of [clip, spoken]) assert.match(src, /swAll: \['Whole Swipe file', 'Ganzes Swipe file', 'Todo el Swipe file'\]/);
});
test('B-rolls carry their number, so "B-roll 2" means the second one on the shelf', () => {
  /* changed 9 Dec 2026 (one profile, DECISIONS.md "9 Dec 2026: the Studio is one profile"): the small B-roll thumbs stand in shelf order and say their number in the spoken label */ assert.match(clip, /aria-label="' \+ esc\(t\('rollN', ri \+ 1\) \+ ', ' \+ fmt\(r\.dur\)\)/); assert.match(clip, /rollN: \['B-roll \{p\}', 'B-Roll \{p\}', 'B-roll \{p\}'\]/);
  assert.match(clip, /function rollNo\(id\) \{ for \(var i = 0; i < rolls\.length; i\+\+\) if \(rolls\[i\]\.id === id\) return i \+ 1; return 0; \}/);
  assert.match(page, /\.vm-no\{position:absolute;right:8px;bottom:8px;/);
});
test('a tile never shows another B-roll\'s picture (frames of the B-roll you left are thrown away)', () => {
  assert.match(clip, /var mine = FR;/); assert.match(clip, /if \(FR !== mine \|\| !cs\[i\]\) return;/);
});

/* ---------- speaking to the chat ---------- */
test('speaking: with an empty line the round button is a microphone; what you say lands in the line and is only sent when you tap', () => {
  assert.match(chat, /var SR = W\.SpeechRecognition \|\| W\.webkitSpeechRecognition;/);
  assert.match(chat, /function micMode\(d\) \{ return !!\(SR && !d\.noMic && !d\.rec && !d\.busy && !String\(d\.ta\.value \|\| ''\)\.trim\(\)\); \}/);
  assert.match(chat, /d\.form\.addEventListener\('submit', function \(e\) \{ e\.preventDefault\(\); if \(micMode\(d\)\) return listen\(d\); send\(d\); \}\);/);
  assert.match(chat, /r\.onresult = function \(e\) \{ if \(d\.rec !== r\) return; d\.ta\.value = \(base \+ heard\(e\.results\)\)\.slice\(0, 2400\); d\.grow\(\); goPaint\(d\); \};/, 'heard words go into the line, nothing runs');
  assert.doesNotMatch(chat.slice(chat.indexOf('function listen(d) {'), chat.indexOf('function hush(d) {')), /send\(d\)|run\(d/, 'listening never sends on its own');
  assert.match(chat, /if \(why === 'not-allowed' \|\| why === 'service-not-allowed' \|\| why === 'audio-capture'\) \{ d\.noMic = true; d\.say = t\('micNo'\); \}/, 'no microphone: it says so and the button is the arrow again');
  assert.match(chat, /r\.lang = S\.L === 'de' \? 'de-DE' : S\.L === 'es' \? 'es-ES' : 'en-US';/);
  assert.match(page, /\.sc-dock\.mic \.sc-go \.sc-i-mic\{display:block\}\.sc-dock\.mic \.sc-go \.sc-i-go\{display:none\}/);
});
test('speaking: a phone that repeats the whole sentence with every result does not double the words', () => {
  const H = W.StudioChat._heard, r = a => a.map(x => [{ transcript: x }]);
  assert.strictEqual(H(r(['new texts ', 'for b-roll two'])), 'new texts for b-roll two', 'separate pieces are joined');
  assert.strictEqual(H(r(['new', 'new texts', 'new texts for b-roll two'])), 'new texts for b-roll two', 'growing repeats replace each other');
  assert.strictEqual(H(r(['Neue Texte', 'neue texte bitte'])), 'neue texte bitte'); assert.strictEqual(H(r([])), '');
});

/* ---------- a first-timer (10 Dec 2026: "design it so it makes sense for new people seeing it for the first time") ---------- */
const acc = R('studio/accounts.js');
test('first time: an account with nothing in it opens on Clip, an account with inspo on its grid; a section you picked stays', () => {
  /* changed 9 Dec 2026 (one profile, DECISIONS.md "9 Dec 2026: the Studio is one profile"): no sections, so nothing to pick: every account opens on the one profile */ assert.doesNotMatch(acc, /var PT0\b|PT = '/);
  assert.match(acc, /main\.innerHTML = h \+ '<div id="vmProf" class="vm-prof one"><\/div><div id="spProf" class="sp-prof one"><\/div>';/);
  assert.match(acc, /S\.setTab\('profile'\);   \/\* 9 Dec 2026: one profile, so #broll, #clip and #spoken all land on it \*\//, 'a shortcut from Home lands on the profile');
});
test('first time: with no video yet the chat says where to start, and the note under the shelf is the three steps', () => {
  assert.match(clip, /hello: function \(\) \{ return LOADED && !rolls\.length && !ADDING \? W\.StudioChat\.t\('helloNoRoll'\) : ''; \}/);
  assert.match(clip, /function loadRolls\(\) \{ return loadMade\(\)\.then\(bAll\)\.then\(function \(l\) \{ LOADED = true;/, 'only once the shelf was really read');
  assert.match(chat, /function hello\(d\) \{ var h = ''; try \{ h = d\.api && d\.api\.hello \? d\.api\.hello\(\) : ''; \} catch \(e\) \{ \} return h \|\| t\(d\.kind === 'clip' \? 'helloClip' : 'helloSp'\); \}/);
  assert.match(chat, /if \(!d\.say && !d\.busy && hello\(d\) !== d\.hi\) paint\(d\);/, 'the first line follows when the first video comes in');
  assert.strictEqual(W.StudioChat.t('helloNoRoll'), 'Start by adding a video from your phone: tap ＋ Add B-roll below. Then tell me what to make of it.');
  assert.match(clip, /noRolls: \['1\. Add a video \(a B-roll\)\.  2\. Tell the chat what to write on it\.  3\. 🎬 Make, then 📲 Save\.',/);
  assert.doesNotMatch(clip, /Fill texts and Save|tap ✨ Fill texts for new ones/, 'the button has been called ✨ New texts for a while');
});
test('first time: the empty Inspo grid says what Inspo is for and has its own button', () => {
  assert.match(acc, /noInspo: \['Inspo = videos you want to sound like\. Pick some from the Swipe file and your texts are written in their style\.',/);
  assert.match(acc, /pickInspo: \['＋ Pick videos', '＋ Videos wählen', '＋ Elegir vídeos'\]/);
  /* changed 9 Dec 2026 (one profile, DECISIONS.md "9 Dec 2026: the Studio is one profile"): no Inspo grid; Inspo is a number in the profile head and a row of the ☰ menu, both open the picker, and the row says what Inspo is for */ assert.match(acc, /\['pick', '⭐', t\('mInspo'\) \+ ' · ' \+ \(\(a && a\.inspo\) \|\| \[\]\)\.length, t\('mInspoS'\)\]/);
});
test('first time: with no video yet the chat\'s one ready-made ask is the first step itself (it opens the phone\'s video picker)', () => {
  assert.match(clip, /tips: function \(\) \{ return LOADED && !rolls\.length && !ADDING \? \[\['add', '＋ ' \+ t\('add'\), 1\]\] : null; \},/);
  assert.match(clip, /tip: function \(k\) \{ if \(k !== 'add'\) return false; var f = D\.getElementById\('vmFileP'\); if \(f\) f\.click\(\); return true; \}/);
  assert.match(chat, /if \(own && own\.length\) return own\.concat\(\[\['help', t\('tHelp'\)\]\]\);/);
  assert.match(chat, /if \(d\.api && d\.api\.tip && d\.api\.tip\(k\)\) return;/);
  assert.match(page, /\.sc-tips \.pill\.acc\{background:var\(--acc2\);color:#050912;border-color:var\(--acc2\);font-weight:800\}/);
});
