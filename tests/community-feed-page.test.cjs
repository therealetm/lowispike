/* 9 Dec 2026 (Emmanuel, msg 9): Feed is a full-width page like your own Instagram profile (pictures first, everything else under
   them, one style), the Community row is five centred words (Chat, For You, Circle, Feed, Profile) with + only in For You, a page
   with its own header starts at the top, Misty does not chatter over Community, and a chat photo the check could not read says why. */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const R = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');

test('the row: five words, Profile last, no round + or profile button', () => {
  const ui = R('community-rooms-ui.js');
  /* 29 Dec 2026 (the owner: a moved tab "snaps back"; a page opens "the thing that's at number 1", DECISIONS.md). Before: Feed and Ranking were written out before the Profile word */
  assert.match(ui, /tabOrder\(\)\.map\(k=>[^\n]*?\.join\(''\)\+'<button type="button" role="tab" class="rm-tab rm-menu-btn" data-rm="menu"><\/button><\/div><\/div>/);
  assert.doesNotMatch(ui.replace(/\/\*[\s\S]*?\*\//g, ''), /class="rm-pf/);
  assert.match(ui, /pfTab:\['Profile','Profil','Perfil'\]/);
  const css = R('community-rooms.css');
  assert.match(css, /\.rm-bar \.rm-top\{justify-content:center\}/);
  assert.match(css, /\.rm-fy #cmPaneFeed #cmFeed>\.r3f-fab\{display:inline-flex!important;position:absolute!important;[^}]*bottom:calc\(14px \+ var\(--sab,0px\)\)/, '+ New post floats in For You');
});

test('Feed: Instagram order (head, buttons, tabs, grid, then the rest) in one full-width page', () => {
  const html = R('index.html');
  const i = html.indexOf('const fp = host && window.LowiR3 && LowiR3.feedParts');
  assert.ok(i > 0);
  /* changed 20 Dec 2026 (profile-one; Emmanuel: "make feed Profil look like your new design ... the same design for all"): the Feed tab
     is the person page seen as yourself (LowiProfilePage.feed: head, tabs, grid; About you moved to its More page). The layout pinned
     below is what shows only while profile-page.js is missing; it comes after the new one. */
  const j = html.indexOf('if (PPF) {', i), jEnd = html.indexOf('return; }', j);
  assert.ok(j > i, 'the new page is tried first');
  const nu = html.slice(j, jEnd), nOrder = ['data-pp-feed="head"', 'PPF.feedTabs(k2)', 'data-pp-feed="grid"', 'fy-pgrid'].map(k => nu.indexOf(k));
  nOrder.forEach((n, k) => assert.ok(n > 0 && (k === 0 || n > nOrder[k - 1]), 'new order ' + k));
  assert.ok(!/fy-ighead|fy-igmore|fy-igacts|fp\.more/.test(nu), 'nothing of the old header or the rows under the grid in the new page');
  assert.match(nu, /data-tr="prof-edit"/, 'Edit posts sits beside the count of the open tab');
  /* changed 24 Dec 2026 (one profile editor; Emmanuel: "This whole thing is still messy ... We need to unify everything"): my own More page is gone, and
     with it the block that drew About you for it */
  assert.ok(!/feedMoreMount/.test(html), 'About you is no longer drawn for a More page');
  const blk = html.slice(jEnd + 9, html.indexOf('return; }', jEnd + 9));
  const order = ['fy-ighead', 'fy-iginfo', 'fy-igacts', 'tabs + banner', 'fy-pgrid', 'fy-igmore'].map(k => blk.indexOf(k));
  order.forEach((n, k) => assert.ok(n > 0 && (k === 0 || n > order[k - 1]), 'order ' + k));
  assert.match(blk, /data-tr="prof-edit"/, 'Edit posts sits in the button row');
  assert.match(html, /R3\.feedParts = function\(\)\{[^]*?more: q\.rest \+ foptsHTML\(\)/);
  assert.match(html, /function mpParts\(p, o\)\{/);
  assert.match(html, /function memberHTML\(p, o\)\{\n  o = o \|\| \{\}; const q = mpParts\(p, o\)/, 'other members keep the same card');
  assert.match(html, /\["Edit posts", "Beiträge bearbeiten", "Editar posts"\], \["About you", "Über dich", "Sobre ti"\]/);
  assert.match(html, /if \(op && op\.classList\.contains\("fy-ig"\)\) \{ listSheet\(b\.dataset\.k, f, false\); break; \}/, 'Photos / Links / Saved redraw in place');
  assert.match(html, /\|\| !!c\.closest\("\.fy-igmore"\)/, 'your own level card under the grid is yours');
  const css = R('community-rooms.css');
  assert.match(css, /\[data-rm-view=feed\]>\.rm-view>\.rm-feed:not\(\[hidden\]\)\{border:0!important;border-radius:0!important;background:transparent!important/);
  assert.match(css, /height:calc\(100dvh - var\(--rm-vt,150px\)\)/);
  assert.match(R('room-frost.css'), /\.rm-frame\.rm-feed \{ background-color: transparent !important; background-image: none !important;\n  border: 0 !important;/);
});

test('Feed: a screen opened from its buttons comes back to Feed', () => {
  const html = R('index.html');
  assert.match(html, /LowiG2E\.direct\(k\); backToFeed\(\);/);
  assert.match(html, /if \(left && id === "tab-foryou"\) \{ clearInterval\(t\); try \{ window\.LowiRoomsUI && LowiRoomsUI\.openOn && LowiRoomsUI\.openOn\("feed"\)/);
});

test('a page with its own header has no extra room above it', () => {
  assert.match(R('sheet-page.css'), /html:root:root:root:root body #sheetwrap #sheet\.lw-page:has\(\.pg-head\) \{ padding-top: 0 !important; \}/);
});

/* lookFood run for real with stub modules: one quiet second try, then a reason on the chip */
function lookFoodRig(answers) {
  const chat = R('community-chat.js');
  const a = chat.indexOf('const FOOD_RETRY='), b = chat.indexOf('/* Oct 16: while the field is empty', a);
  assert.ok(a > 0 && b > a);
  let calls = 0;
  const A = { prep: async () => 'data:image/jpeg;base64,AAAA', analyse: async (img, o) => { const x = answers[calls++]; if (x instanceof Error) throw x; return x; } };
  const env = { pendingPhoto: null, refreshed: 0 };
  const f = new Function('W', 'env', 'FOOD_MS', 'LC', 'foodWanted', 'foodCard', 'refresh', 'tr', 'compName',
    'let pendingPhoto;Object.defineProperty(env,"pp",{get:()=>pendingPhoto,set:v=>{pendingPhoto=v;}});let notice="";' + chat.slice(a, b) + '\nreturn lookFood;');
  const lookFood = f({ LowiFoodAI: A }, env, 35000, () => 'en', () => true, r => (r && r.isFood ? { st: 'ok', title: 'x' } : null), () => { env.refreshed++; }, () => '', () => 'Misty');
  return { lookFood, env, calls: () => calls };
}
const err = c => Object.assign(new Error(c), { code: c });

test('chat photo: a failed check is tried once more and then says why', async () => {
  let g = lookFoodRig([err('slow'), { isFood: true }]); let pin = { blob: {} }; g.env.pp = pin;
  await g.lookFood(pin, null); assert.strictEqual(g.calls(), 2); assert.strictEqual(pin.ai.st, 'ok', 'the second try is used');
  g = lookFoodRig([err('failed'), err('failed')]); pin = { blob: {} }; g.env.pp = pin;
  await g.lookFood(pin, null); assert.strictEqual(g.calls(), 2); assert.deepStrictEqual(pin.ai, { st: 'plain', why: 'failed' });
  g = lookFoodRig([err('limit')]); pin = { blob: {} }; g.env.pp = pin;
  await g.lookFood(pin, null); assert.strictEqual(g.calls(), 1, 'no second try when none are left'); assert.strictEqual(pin.ai.why, 'limit');
  g = lookFoodRig([{ isFood: false, dishes: [] }]); pin = { blob: {} }; g.env.pp = pin;
  await g.lookFood(pin, null); assert.strictEqual(pin.ai.why, 'notfood');
});

test('chat photo: the reasons and Try again in three languages', () => {
  const chat = R('community-chat.js');
  for (const k of ['noRead', 'notFood', 'off', 'out', 'again']) assert.strictEqual((chat.match(new RegExp(',' + k + ":'[^']+'", 'g')) || []).length, 3, k);
  assert.match(chat, /if\(k==='again'\)\{lookFood\(pin,null,true\);return;\}/);
  assert.match(chat, /class="smp-again cs-food-again" data-sfx="none" data-csfix="again"/); /* changed 28 Dec 2026: the button in the stats popup */
});
