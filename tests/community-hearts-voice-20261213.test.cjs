'use strict';
/* 13 Dec 2026, the owner's Community round:
   - "we don't want people to feel like they're competing for numbers ... the only emoji that we need, just heart ... Simply you click on
     the heart, it is always there": hearts only, no counts, no emoji picker; the soft hearts float up the picture (Instagram story).
   - "You can see the profile pictures of the people that liked": up to three faces, no number.
   - "I don't like that there's a black bar ... like the widget room design style, but for BeReal": the photo fills a rounded glass card.
   - "the chat room voice note feature doesn't work": a tap on the mic records a voice note again; a playing note is not stopped by its
     hidden twin in the galaxy bubbles; the recording bar takes the whole row.
   - "We don't want any timestamp, so it looks more active": no times or day markers on messages and posts (data keeps m.ts).
   - "My family already has the link ... It doesn't have to be in the app anymore": no Secret Santa entry in the app. */
const { test } = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), vm = require('node:vm'), path = require('node:path');
const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const js = read('community-chat.js'), post = read('chat-meal-post.css'), voiceCss = read('community-voice.css'), feed = read('community-feed.js');
const fnBody = (src, name) => { const i = src.indexOf('function ' + name + '('); assert(i >= 0, name); let d = 0, j = src.indexOf('{', i); for (; j < src.length; j++) { if (src[j] === '{') d++; else if (src[j] === '}' && --d === 0) break; } return src.slice(i, j + 1); };
const HEART = '❤️';

function hearts(scope) {
  const COPY = { you: ['You'], like: ['Like'], liked: ['Liked · tap for more hearts'], likedBy: ['Liked by {n}'] };
  const ctx = { scope, esc: s => String(s), tr: k => COPY[k][0], fill: (k, n) => COPY[k][0].replace('{n}', n), mate: (id) => '<span class="cp-form">' + id + '</span>', sid: s => String(s).slice(0, 4),
    button: (a, label, attrs, cls) => '<button type="button" class="' + cls + '" data-chat="' + a + '" ' + attrs + '>' + label + '</button>' };
  vm.createContext(ctx);
  const a = js.indexOf("const HEART='"), b = js.indexOf('function heartBurst(');
  vm.runInContext(js.slice(a, b) + ';this.heartRows=heartRows;this.heartHTML=heartHTML;this.HEART=HEART;', ctx);
  return ctx;
}
const rx = (who, uid, emoji) => ({ message_id: 'p1', user_id: uid, who, emoji: emoji || HEART });

test('a photo post always has the heart; no count, no picker, no floating hearts before anyone left one', () => {
  const H = hearts('me'), h = H.heartHTML({ id: 'p1' }, [], true);
  assert.match(h, /data-chat="heart" data-id="p1" data-emoji="❤️" aria-pressed="false" aria-label="Like"/);
  assert.doesNotMatch(h, /cm-hfloat|cm-likers|cm-addrx|data-chat="more"/);
  /* changed 13 Dec 2026, norm (Emmanuel's technical drawing: photo and text post are one base component): the heart is always there on a text post too */
  { const h0 = H.heartHTML({ id: 't1' }, [], false); assert.match(h0, /class="cm-heart"/, 'a text message nobody liked still has its heart'); assert.doesNotMatch(h0, /cm-likers|cm-hfloat/, 'and no faces, no floating hearts'); }
});

test('one heart per person, other old reactions are not drawn; faces of the last three, floating hearts one per heart, never a number', () => {
  const H = hearts('me');
  const rows = H.heartRows([rx('Bea', 'b'), rx('Bea', 'b'), rx('Cy', 'c', '👏'), rx('Dee', 'd'), rx('Me', 'me'), rx('Eli', 'e')]);
  assert.deepEqual(Array.from(rows, r => r.user_id), ['b', 'd', 'me', 'e']);
  const h = H.heartHTML({ id: 'p1' }, rows, true);
  assert.equal((h.match(/<i style=/g) || []).length, 3, 'at most three soft hearts float up the picture (13 Dec 2026: 12 crashed iPhone Safari)');
  assert.equal((h.match(/class="cm-liker"/g) || []).length, 0, 'no faces (13 Dec 2026: no profile pictures in the chat)');
  assert.match(h, /<span class="cp-sr">Liked by Eli, You, Dee<\/span>/, 'named for VoiceOver, newest first');
  assert.match(h, /aria-pressed="true" aria-label="Liked · tap for more hearts"/, 'your own heart shows');
  assert.doesNotMatch(h.replace(/<[^>]*>/g, ''), /\d/, 'no number in the visible text');
  const many = []; for (let i = 0; i < 20; i++) many.push(rx('P' + i, 'u' + i));
  assert.equal((H.heartHTML({ id: 'p1' }, H.heartRows(many), true).match(/<i style=/g) || []).length, 3, 'at most three float at once (13 Dec 2026, iPhone crash)');
});

test('tapping the heart leaves one heart (the existing reactions path) and only floats more hearts after that', async () => {
  let calls = [], bursts = 0, refreshed = 0;
  const ctx = { scope: 'me', HEART, notice: '', tr: k => k, own: () => ({ n: 'Me' }), refresh: () => refreshed++, heartBurst: () => bursts++,
    H: { reactions: () => ctx.rows }, rows: [], transport: { react: async (id, em, n) => { calls.push([id, em, n]); ctx.rows.push({ message_id: id, user_id: 'me', emoji: em }); } } };
  vm.createContext(ctx);
  vm.runInContext('async ' + fnBody(js, 'heartTap') + ';this.tap=heartTap;', ctx);
  await ctx.tap({}, 'p1'); await ctx.tap({}, 'p1'); await ctx.tap({}, 'p1');
  assert.deepEqual(calls, [['p1', HEART, 'Me']], 'one stored heart, never taken back by a tap');
  assert.equal(bursts, 3, 'every tap floats a heart on this phone');
  assert.match(js, /else if\(a==='heart'\)\{heartTap\(b,id\);\}/);
  assert.match(js, /K\.SHOW\.filter\(x=>x\[0\]===HEART\)/, 'the ··· menu offers the heart only (and takes yours back)');
});

test('the photo fills a rounded teal-glass card: no black strip under it, the heart row on the picture, calm with Reduce Motion', () => {
  assert.match(post, /\.cm-bub\.cm-pbub:has\(> \.cs-meal\)>\.cs-photo\{bottom:0!important;height:100%!important/);
  assert.match(post, /border-color:rgba\(94,234,212,\.38\)!important/);
  assert.match(post, /border-radius:26px!important/);
  assert.match(post, /html:not\(\[data-tb-keep\]\) body #cmPaneChat/, 'teal only outside True Black');
  assert.match(post, /\.cm-pbub:has\(> \.cs-meal\)>\.cm-rx\{position:absolute!important;left:0!important;right:0!important;bottom:0!important/);
  assert.match(post, /linear-gradient\(135deg,#ffb347 0%,#ff3b6b 48%,#a43bff 100%\)/, 'Instagram-like gradient hearts');
  assert.match(post, /@media \(prefers-reduced-motion:reduce\)\{\s*#cmPaneChat \.cm-hfloat i\{animation:none/);
});

test('voice notes: a tap on the mic records (no tap-to-dictate), started inside the touch; the recording bar takes the whole row', () => {
  assert.match(js, /const MIC_DICTATE=false;\nfunction micDictates\(\)\{return MIC_DICTATE&&micCanDictate\(\);\}/);
  assert.match(js, /if\(!micDictates\(\)\)\{recStart\('hold',e\.clientX,true\);return;\}/);
  assert.match(js, /const ml=micDictates\(\)\?tr\('micBtn'\):tr\('voiceBtn'\)/, 'the mic is labelled "Record a voice note"');
  assert.match(voiceCss, /#cmPaneChat#cmPaneChat#cmPaneChat#cmPaneChat \.cm-inrow\.cs-recording > :not\(\.cs-rec-host\)\{display:none!important\}/);
});

test('a playing voice note keeps playing while its hidden twin in the galaxy bubbles comes first in the page', () => {
  const a = js.indexOf('let vGone=0;'), b = js.indexOf('function voiceSync(){'), SRC = 'https://x.supabase.co/v.webm';
  const hidden = { isConnected: true, getAttribute: () => SRC, getBoundingClientRect: () => ({ width: 0, height: 0 }) };
  const shown = { isConnected: true, getAttribute: () => SRC, getBoundingClientRect: () => ({ width: 240, height: 48 }) };
  let list = [hidden, shown];
  const ctx = { vAudio: { paused: false, pause() { this.paused = true; } }, vSrc: SRC, D: { querySelectorAll: () => list } };
  vm.createContext(ctx);
  vm.runInContext('var vAudio=this.vAudio,vSrc=this.vSrc;' + js.slice(a, b) + ';this.tick=voiceGone;', ctx);
  for (let i = 0; i < 6; i++) ctx.tick();
  assert.equal(ctx.vAudio.paused, false);
  list = [hidden]; ctx.tick(); ctx.tick(); ctx.tick();
  assert.equal(ctx.vAudio.paused, true, 'only hidden buttons left: paused');
});

test('no times on messages or posts: no clock, no day markers, no "2 h"; the data keeps its time for the order', () => {
  assert.match(js, /const SHOW_TIMES=false;\nfunction dayLine\(m,prev\)\{if\(!SHOW_TIMES\)return '';/);
  assert.doesNotMatch(js.replace(/SHOW_TIMES\?'<[^']*time datetime=[^:]*:''/g, '').replace(/SHOW_TIMES\?'<time datetime=[^)]*\)\+'<\/time>':''/g, ''), /'<time datetime=/, 'every message time sits behind SHOW_TIMES');
  assert.doesNotMatch(fnBody(feed, 'postHTML'), /ago\(/);
  assert.doesNotMatch(fnBody(feed, 'commentHTML'), /ago\(/);
  assert.doesNotMatch(read('community-rooms-ui.js'), /'<time>'\+esc\(ago\(x\.ts\)\)/);
  assert.doesNotMatch(read('index.html'), /ago\(p\.ts\)/, 'For You and tribe posts show no age');
  assert.match(read('community-tg.css'), /\.cm-foot:not\(:has\(time\)\)\{height:0!important/, 'the empty footer takes no room');
});

test('the feed (Phase 5) has the same hearts: one heart button, faces, floating hearts on pictures, no picker or counts', () => {
  const bar = fnBody(feed, 'rxBar');
  assert.match(bar, /data-cfd="heart"/); assert.match(bar, /cfd-likers/);
  assert.doesNotMatch(bar, /data-cfd="pick"|cfd-pick|r\.n\b/);
  assert.match(feed, /if \(k === 'heart'\) heart\(b\);/);
  assert.match(read('community-feed.css'), /@media \(prefers-reduced-motion:reduce\)\{\.cfd-hfloat i\{animation:none/);
});

test('Secret Santa is not reachable from inside the app; its own page stays', () => {
  assert.doesNotMatch(read('redesign-p1.js'), /rd-santa|santa\/\?in=1|SANTA_UNTIL/);
  assert.doesNotMatch(feed, /data-cfd="santa"|SANTA_UNTIL/);
  assert.match(read('circle-games.js'), /santa: true, off: true \}/);
  assert.match(read('circle-games.js'), /if \(g\.santa && g\.off\) \{ if \(cur === 'santa'\) \{ cur = 'billard'; sync\(\); \} return; \}/);
  assert.ok(fs.existsSync(path.join(__dirname, '..', 'santa', 'index.html')), 'the santa/ page itself is untouched');
});
