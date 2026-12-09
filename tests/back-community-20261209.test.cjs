/* 9 Dec 2026, Back audit (Emmanuel: "the back button isn't working the way it should. It's always sending me directly into the home
   page ... sometimes I just want to go back once"): in Community, on her page and in Settings every Back (the round Back, the edge
   swipe, the phone's Back, Escape, Done) goes exactly one step back to where you came from. */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');

/* the place trail of community-rooms-ui.js, run on its own with a tiny fake Community */
function community() {
  const src = read('community-rooms-ui.js');
  const a = src.indexOf("let trail=[],here=''"), b = src.indexOf('function back(){', a);
  assert.ok(a > 0 && b > a, 'the trail code is in community-rooms-ui.js');
  const timers = [];
  const ctx = { at: 'chat', game: 'billard', labels: 0, setTimeout: f => { timers.push(f); return timers.length; }, clearTimeout: () => {} };
  ctx.W = { LowiSections: { label: () => { ctx.labels++; } }, LowiCircleGames: { current: () => ctx.game, select: g => { ctx.game = g; ctx.at = 'room'; } } };
  ctx.LowiCircleGames = ctx.W.LowiCircleGames;
  vm.createContext(ctx);
  vm.runInContext('var bar={isConnected:true};function pageActive(){return true}function cur(){return at}' +
    'function setTab(chat){at=chat?"chat":"room"}function showView(v){at=v}' + src.slice(a, b) +
    ';this.api={placeNote,noteNow,step,forget,trail:()=>JSON.stringify(trail),here:()=>here}', ctx);
  const go = (p, g) => { ctx.at = p; if (g) ctx.game = g; ctx.api.noteNow(); };
  const flush = () => { while (timers.length) timers.shift()(); };
  return { ctx, api: { ...ctx.api, trail: () => JSON.parse(ctx.api.trail()) }, go, flush };
}

test('Community: Back steps one place back, and from the place it opened on it leaves (Home)', () => {
  const { api, go, ctx, flush } = community();
  go('chat');                      /* Community opens on Chat */
  go('room');                      /* Circle */
  go('rank', 'rank');              /* Ranking */
  assert.deepStrictEqual(api.trail(), ['chat', 'room:billard']);
  assert.strictEqual(api.step(), true); flush();
  assert.strictEqual(ctx.at, 'room', 'Ranking > Back = Circle, not Home');
  assert.strictEqual(api.step(), true); flush();
  assert.strictEqual(ctx.at, 'chat', 'Circle > Back = Chat');
  assert.strictEqual(api.step(), false, 'Chat was the first place: Back leaves Community');
});

test('going to and fro between two tabs never piles up Backs; Circle games count as places', () => {
  const { api, go } = community();
  go('chat'); go('fy'); go('room'); go('fy');
  assert.deepStrictEqual(api.trail(), ['chat'], 'For You > Circle > For You is one step from Chat');
  go('room', 'billard'); go('room', 'santa');
  assert.deepStrictEqual(api.trail(), ['chat', 'fy', 'room:billard']);
  go('room', 'billard');          /* the Christmas page's own Back (circle-games.js santaBack) */
  assert.deepStrictEqual(api.trail(), ['chat', 'fy']);
  api.forget();
  assert.deepStrictEqual(api.trail(), []);
});

test('every Back reaches the trail: round Back, edge swipe, phone Back and Escape (section-nav.js), and Home forgets it', () => {
  const nav = read('section-nav.js');
  assert.match(nav, /if \(tabOf\(\) === 'foryou'\) \{ const U0 = W\.LowiRoomsUI; if \(U0 && typeof U0\.step === 'function'\) \{ try \{ if \(U0\.step\(\)\) return true; \}/);
  assert.match(nav, /const t = tabOf\(\); if \(\(t === 'foryou' \|\| t === 'profile'\) && innerBack\(\)\) return;\s*close\(\); \}\);/, 'the round Back steps inside first');
  assert.match(nav, /inner = tabOf\(\) === 'foryou' && !!\(U && U\.trail && U\.trail\(\)\.length\)/, 'it says Back, not Back to Home, while there is a step inside');
  const ui = read('community-rooms-ui.js');
  assert.match(ui, /function back\(\)\{if\(step\(\)\)return true;/, 'the chat\'s own arrow uses the same trail');
  assert.match(ui, /function paint\(\)\{placeNote\(\);/);
  assert.match(ui, /if\(!h\|\|h\.classList\.contains\('active'\)\)forget\(\);/, 'the trail is forgotten only when Home shows');
  assert.match(read('circle-games.js'), /if \(W\.LowiRoomsUI && W\.LowiRoomsUI\.note\) W\.LowiRoomsUI\.note\(\);/);
});

test('a page over the chat (Settings, Your details, a classic sheet) closes alone: the chat does not close too and send Community Home', () => {
  const chat = read('community-chat.js');
  assert.match(chat, /let escOver=false;D\.addEventListener\('keydown',e=>\{if\(e\.key==='Escape'\)escOver=!!D\.querySelector\('\.r2-ov\.on, #sheetwrap\.open, #sheetwrap\.show, body > \[aria-modal="true"\]:not\(\[hidden\]\)/);
  assert.match(chat, /if\(e\.key==='Escape'&&threadOpen&&active\(\)&&!escOver&&/);
});

test('the round Back on a page that closes on a tap outside is one step, not two', () => {
  assert.match(read('atmosphere.js'), /if \(e\.target && e\.target\.closest && e\.target\.closest\('#lwBX, \.lw-bx'\)\) return;/);
  assert.match(read('world-audio.js'), /e\.target\.closest\('\.wa-btn, #lwBX, \.lw-bx'\)\)\) togglePanel\(false\);/);
});

test('her page: Growth and the Aura shop fold away on Back, Escape and the phone\'s Back before her page closes', () => {
  const mh = read('misty-hub.js');
  assert.doesNotMatch(mh, /class="mh-sback" data-mh="sback" data-no-bx/, 'the round Back takes the section\'s Back');
  assert.match(mh, /data-back-step="' \+ esc\(sec \|\| 'top'\) \+ '"/, 'the phone\'s Back sees the step (back-swipe.js data-back-step)');
  assert.match(mh, /if \(e\.key !== 'Escape' \|\| !sec \|\| e\.defaultPrevented\) return;[\s\S]{0,400}if \(top && ov && top !== ov\) return;\s*e\.preventDefault\(\); e\.stopImmediatePropagation\(\); b\.click\(\);/);
  const g = read('jelly-garden.js');
  assert.match(g, /back: 'Back',/); assert.match(g, /back: 'Zurück',/); assert.match(g, /back: 'Atrás',/);
  assert.doesNotMatch(g, /Back to home|Zurück nach Hause|Volver al hogar/, 'the garden goes back to where it was opened, not always Home');
});

test('Letters: Done after sending is one step back, not out of Letters', () => {
  const sl = read('stone-letters.js');
  assert.match(sl, /if \(k === 'close'\) return backOne\(\);/);
  assert.match(sl, /if \(ev\.key === 'Escape'\) \{ if \(S\.page\) \{ backOne\(\);/);
});
