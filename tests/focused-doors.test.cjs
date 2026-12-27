/* 4 Dec 2026 focused doors (Kitchen, Move, Chat, Gap, Sleep, plus Studio's own icon) and share links on lowispike.com. */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const R = (...p) => path.join(__dirname, '..', ...p);
/* 27 Dec 2026 (the owner: "water logging shouldn't be a thing anymore"): Water is no door any more; it left this list (the test
   "water door" below says what is left of it). */
const DOORS = { kitchen: 'door', move: 'move', chat: 'foryou', gap: 'door', sleep: 'door', companion: 'home', mystore: 'foryou', behealthy: 'foryou', dac: 'door', pmos: 'door' };
const html = fs.readFileSync(R('index.html'), 'utf8');

function headScript() {
  const i = html.indexOf('<script>/* 4 Dec 2026 (Emmanuel: "every bubble');
  assert.ok(i > 0, 'door head script present');
  return html.slice(html.indexOf('>', i) + 1, html.indexOf('</script>', i));
}
function runHead(search, opts) {
  opts = opts || {};
  const attrs = { manifest: 'manifest.webmanifest?v=generic2', icon: 'data:image/png;base64,AAA', title: 'LOWiSPIKE' };
  const el = (k) => ({ setAttribute: (a, v) => { attrs[k] = v; } });
  const classes = [];
  const store = Object.assign({}, opts.session || {});
  const ctx = {
    location: { search }, URLSearchParams, navigator: { standalone: !!opts.standalone },
    sessionStorage: { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: (k) => { delete store[k]; } },
    document: {
      documentElement: { classList: { add: (...c) => classes.push(...c) }, setAttribute() { } },
      querySelector: (q) => q.includes('manifest') ? el('manifest') : q.includes('apple-touch-icon') ? el('icon') : q.includes('web-app-title') ? el('title') : null,
      title: ''
    }
  };
  ctx.window = ctx;
  vm.runInNewContext(headScript(), ctx);
  return { attrs, classes, door: ctx.LowiDoor, title: ctx.document.title, store };
}

test('each door: own manifest (own id + start URL), own icon files, short link page', () => {
  for (const k of Object.keys(DOORS)) {
    const m = JSON.parse(fs.readFileSync(R('doors', k + '.webmanifest'), 'utf8'));
    assert.strictEqual(m.start_url, '../?door=' + k);
    assert.strictEqual(m.id, '../?door=' + k);
    assert.strictEqual(m.scope, '../');
    assert.strictEqual(m.display, 'standalone');
    for (const ic of m.icons) assert.ok(fs.existsSync(R('doors', ic.src)), k + ' icon ' + ic.src);
    const page = fs.readFileSync(R(k, 'index.html'), 'utf8');
    assert.ok(page.includes("location.replace('../?door=" + k + "'"), k + ' short link forwards to its door');
    assert.ok(page.includes('href="../doors/' + k + '/icon-180.png"'), k + ' short link has its icon');
    assert.ok(page.includes('https://lowispike.com/' + k + '/'), k + ' short link canonical on the domain');
  }
  const ids = Object.keys(DOORS).map((k) => JSON.parse(fs.readFileSync(R('doors', k + '.webmanifest'), 'utf8')).id);
  assert.strictEqual(new Set(ids).size, ids.length, 'install identities are distinct');
  const icons = Object.keys(DOORS).concat('studio').map((k) => fs.readFileSync(R('doors', k, 'icon-180.png')).toString('base64'));
  assert.strictEqual(new Set(icons).size, icons.length, 'every door has a different icon');
});

test('head script: ?door= picks the door, swaps name/icon/manifest, routes the world to the door page', () => {
  for (const [k, tab] of Object.entries(DOORS)) {
    const r = runHead('?door=' + k);
    assert.ok(r.door && r.door.id === k);
    assert.strictEqual(r.attrs.manifest, 'doors/' + k + '.webmanifest?v=20261204a');
    assert.strictEqual(r.attrs.icon, 'doors/' + k + '/icon-180.png');
    assert.ok(r.classes.includes('door-' + k));
    assert.strictEqual(r.door.route('home'), tab, 'back to the world lands on the door page');
    assert.strictEqual(r.door.route('scan'), 'scan', 'the camera still opens');
  }
});

test('head script: plain app untouched; unknown door ignored; standalone keeps the door after an in-app reload', () => {
  let r = runHead('');
  assert.strictEqual(r.door, undefined); assert.strictEqual(r.attrs.manifest, 'manifest.webmanifest?v=generic2');
  r = runHead('?door=studio'); assert.strictEqual(r.door, undefined);
  r = runHead('?door=../evil'); assert.strictEqual(r.door, undefined);
  r = runHead('?door=water'); assert.strictEqual(r.door, undefined, '27 Dec 2026: the Water door is closed, its link opens the plain app');
  assert.strictEqual(r.attrs.manifest, 'manifest.webmanifest?v=generic2');
  r = runHead('', { standalone: true, session: { 'lowi.door': 'move' } }); assert.strictEqual(r.door.id, 'move');
  r = runHead('', { standalone: false, session: { 'lowi.door': 'move' } }); assert.strictEqual(r.door, undefined, 'a normal Safari tab without ?door is the world');
});

test('goTab asks the door route first; door scripts are loaded', () => {
  assert.ok(/function goTab\(t\)\{\n\s*if \(window\.LowiDoor && LowiDoor\.route\) t = LowiDoor\.route\(t\);/.test(html));
  for (const f of ['public-link.js', 'sleep-door.js', 'door-mode.js']) assert.ok(html.includes('<script src="' + f + '?v='), f);
});

test('Studio has its own icon now', () => {
  const s = fs.readFileSync(R('studio', 'index.html'), 'utf8');
  assert.ok(s.includes('href="../doors/studio/icon-180.png"'));
  const m = JSON.parse(fs.readFileSync(R('studio', 'manifest.webmanifest'), 'utf8'));
  assert.ok(m.icons.every((i) => i.src.startsWith('../doors/studio/')));
});

test('share and copy leave the app with lowispike.com, path, key and hash unchanged', async () => {
  const shared = [], copied = [];
  const ctx = { navigator: { share: async (d) => { shared.push(d); }, clipboard: { writeText: async (t) => { copied.push(t); } } }, document: { addEventListener() { } } };
  ctx.window = ctx;
  vm.runInNewContext(fs.readFileSync(R('public-link.js'), 'utf8'), ctx);
  await ctx.navigator.share({ title: 'x', url: 'https://therealetm.github.io/lowispike/studio/?s=abc#v12' });
  await ctx.navigator.clipboard.writeText('Look: https://therealetm.github.io/lowispike/?tisch=u1 and https://therealetm.github.io/lowispike');
  assert.strictEqual(shared[0].url, 'https://lowispike.com/studio/?s=abc#v12');
  assert.strictEqual(copied[0], 'Look: https://lowispike.com/?tisch=u1 and https://lowispike.com/');
  assert.strictEqual(ctx.LowiPublicLink('https://lowispike.com/studio/'), 'https://lowispike.com/studio/');
  assert.strictEqual(ctx.LowiPublicLink('https://therealetm.github.io/lowispikeX/'), 'https://therealetm.github.io/lowispikeX/', 'other paths untouched');
  assert.ok(!html.includes('og:url" content="https://therealetm.github.io'));
});

test('sleep: gaps from a frozen heartbeat are flagged', () => {
  const S = require(R('sleep-door.js'));
  const g = S._gapsFrom([0, 15e3, 30e3, 300e3, 315e3], 45e3);
  assert.deepStrictEqual(g, [{ from: 30e3, to: 300e3, why: 'paused' }]);
  const src = fs.readFileSync(R('sleep-door.js'), 'utf8');
  assert.ok(src.includes("wakeLock.request('screen')"));
  assert.ok(src.includes('<button type="button" class="ld-btn ld-btn--glass ld-btn--block" disabled>'), 'AI sorting stays off until decided');
  assert.ok(src.includes("LD().shell({ door: 'sleep'"), 'Sleep is built on the shared design-system shell');
  assert.ok(!/fetch\(|XMLHttpRequest|supabase/i.test(src.replace(/\/\*[\s\S]*?\*\//g, '')), 'no clip leaves the phone');
});

/* 4 Dec 2026: Water is back on Home (Studio took the joystick slot) and is its own door.
   27 Dec 2026 (the owner: "water logging shouldn't be a thing anymore"): the door is closed. The page's code is kept behind its
   switch (WATER_OFF) and still reads the store the same way; open() does nothing, and the short link and an icon someone saved
   from it forward to the plain app. */
test('water door: reads the same water store the Water bubble writes, logs through LowiSpirit', () => {
  const store = {}; const day = (() => { const d = new Date(), p = n => (n < 10 ? '0' : '') + n; return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()); })();
  store.lowi_fast_v1 = JSON.stringify({ water: { [day]: 2.5 } });
  const ctx = { module: { exports: {} }, localStorage: { getItem: k => store[k] || null }, navigator: { language: 'en' }, document: { documentElement: { lang: 'en' } } };
  ctx.globalThis = ctx; vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(R('water-door.js'), 'utf8'), ctx);
  assert.strictEqual(ctx.module.exports._cups(day), 2.5);
  const src = fs.readFileSync(R('water-door.js'), 'utf8');
  assert.match(src, /S\.water\(kind\)/); assert.match(src, /undoWater\(\)/);
  assert.ok(html.includes('<script src="water-door.js?v='));
  assert.match(fs.readFileSync(R('door-mode.js'), 'utf8'), /door\.id === 'water'\) keepWater\(\)/);
  const m = JSON.parse(fs.readFileSync(R('doors/water.webmanifest'), 'utf8'));
  assert.strictEqual(m.start_url, '../?door=water'); assert.strictEqual(m.short_name, 'Water');
  for (const sz of [180, 192, 512]) assert.ok(fs.existsSync(R('doors/water/icon-' + sz + '.png')));
  const wp = fs.readFileSync(R('water/index.html'), 'utf8');
  assert.match(wp, /location\.replace\('\.\.\/'/); assert.ok(!/door=water/.test(wp), 'the old short link forwards to the plain app');
  assert.strictEqual(ctx.module.exports.WATER_OFF, true); assert.strictEqual(ctx.module.exports.open(), false, 'the page does not open');
  assert.strictEqual(ctx.module.exports.isOpen(), false);
});
test('home: Studio sits in the joystick slot, the joystick is hidden, dragging Misty walks her', () => {
  const orbit = fs.readFileSync(R('home-orbit-v2.js'), 'utf8');
  assert.match(orbit, /joy: \(\) => \$\('#whHud \.o8-studio'\)/);
  assert.match(fs.readFileSync(R('home-orbit-v2.css'), 'utf8'), /#whPad, #whPadChip \{ display: none !important; \}/);
  const turn = fs.readFileSync(R('misty-turn.js'), 'utf8');
  assert.match(turn, /P\.drag\(e\.clientX - o\.x0, e\.clientY - o\.y0\)/); assert.match(turn, /LowiPad\.dragEnd\(\)/);
  assert.match(fs.readFileSync(R('misty-pad.js'), 'utf8'), /dragEnd: \(\) =>/);
});

/* 4 Dec 2026: Companion (the living world with Misty) is its own door */
test('companion door: opens the world (home), own manifest, icon and short link', () => {
  const r = runHead('?door=companion');
  assert.strictEqual(r.door.id, 'companion'); assert.strictEqual(r.door.tab, 'home');
  assert.strictEqual(r.door.route('shelf'), 'home'); assert.strictEqual(r.door.route('scan'), 'scan');
  assert.strictEqual(r.title, 'Companion \u00b7 LOWiSPIKE');
  const m = JSON.parse(fs.readFileSync(R('doors/companion.webmanifest'), 'utf8'));
  assert.strictEqual(m.start_url, '../?door=companion'); assert.strictEqual(m.short_name, 'Companion');
  for (const sz of [180, 192, 512]) assert.ok(fs.existsSync(R('doors/companion/icon-' + sz + '.png')));
  const page = fs.readFileSync(R('companion/index.html'), 'utf8');
  assert.match(page, /location\.replace\('\.\.\/\?door=companion'/);
  assert.ok(page.includes('https://lowispike.com/companion/'));
});

/* 4 Dec 2026: Insulin Spike Camera door opens the existing six-tile food check, waits while anything is open */
test('camera door: own link, manifest and icons; reopens the existing chooser only when nothing is open', () => {
  const src = fs.readFileSync(R('camera-door.js'), 'utf8');
  assert.match(src, /LowiLiving\.scan\('cam'\)/); assert.ok(!/getUserMedia/.test(src), 'never touches the camera or microphone itself');
  assert.ok(html.includes('<script src="camera-door.js?v='));
  assert.ok(fs.readFileSync(R('sw.js'), 'utf8').includes('"camera-door.js"'));
  const m = JSON.parse(fs.readFileSync(R('doors/camera.webmanifest'), 'utf8'));
  assert.strictEqual(m.start_url, '../?door=camera'); assert.strictEqual(m.short_name, 'Spike Camera');
  for (const sz of [180, 192, 512]) assert.ok(fs.existsSync(R('doors/camera/icon-' + sz + '.png')));
  assert.match(fs.readFileSync(R('camera/index.html'), 'utf8'), /location\.replace\('\.\.\/\?door=camera'/);
  const ctx = { module: { exports: {} } }; ctx.window = ctx; vm.createContext(ctx);
  vm.runInContext(src, ctx);
  const doc = (ids, q, open) => ({ getElementById: id => ids.includes(id) ? { classList: { contains: () => open } } : null, querySelector: () => q });
  assert.strictEqual(ctx.module.exports.busy(doc([], null, false)), false);
  assert.strictEqual(ctx.module.exports.busy(doc(['b3Cam'], null, false)), true);
  assert.strictEqual(ctx.module.exports.busy(doc([], {}, false)), true);
  assert.strictEqual(ctx.module.exports.busy(doc(['sheetwrap'], null, true)), true);
});

/* 4 Dec 2026: BeHealthy (the food community chat) is its own door; /chat/ keeps opening For You */
test('behealthy door: own manifest, icon and short link, opens straight into the community chat', () => {
  const m = JSON.parse(fs.readFileSync(R('doors/behealthy.webmanifest'), 'utf8'));
  assert.strictEqual(m.start_url, '../?door=behealthy'); assert.strictEqual(m.short_name, 'BeHealthy');
  for (const sz of [180, 192, 512]) assert.ok(fs.existsSync(R('doors/behealthy/icon-' + sz + '.png')));
  assert.match(fs.readFileSync(R('behealthy/index.html'), 'utf8'), /location\.replace\('\.\.\/\?door=behealthy'/);
  assert.match(fs.readFileSync(R('chat/index.html'), 'utf8'), /location\.replace\('\.\.\/\?door=chat'/);
  const dm = fs.readFileSync(R('door-mode.js'), 'utf8');
  assert.match(dm, /door\.id === 'behealthy'\) keepBehealthy\(\)/); assert.match(dm, /U\.setTab\(true, true\)/);
});

test('DAC door: the AI chat fills the app, its Back arrow hidden only while a chat is open', () => {
  const dm = fs.readFileSync(R('door-mode.js'), 'utf8');
  assert.ok(dm.includes("if (door.id === 'dac') keepDac();"));
  assert.ok(/function keepDac\(\)[\s\S]*?!D\.getElementById\('lwAsk'\)[\s\S]*?A\.open\(\{\}\)/.test(dm), 'opens the chat only when none is on screen');
  assert.ok(dm.includes("html.door-dac #lwAsk:not(.ak-list) .ak-b{visibility:hidden"), 'Back stays for the Chats list');
  assert.ok(html.includes('<script src="lowi-ask.js'), 'the AI chat is loaded in the app');
  const m = JSON.parse(fs.readFileSync(R('doors', 'dac.webmanifest'), 'utf8'));
  assert.strictEqual(m.short_name, 'DAC');
});

/* 4 Dec 2026: PMOS Tracker door: the cycle features in one screen, same cycle data, no phase or hormone claims */
test('pmos door: paints from LowiCycle, logs a feeling through LowiCycleCare and LowiCycle.save', () => {
  const day = (() => { const d = new Date(), p = n => (n < 10 ? '0' : '') + n; return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()); })();
  const cyc = { days: {} }; let saved = 0;
  const nodes = [];
  const mk = () => { const n = { attrs: {}, children: [], innerHTML: '', setAttribute(a, v) { this.attrs[a] = v; }, addEventListener(t, f) { this.on = f; } }; nodes.push(n); return n; };
  const body = { kids: [], appendChild(n) { this.kids.push(n); }, contains(n) { return this.kids.includes(n); } };
  const ctx = { navigator: { language: 'en' }, document: { documentElement: { lang: 'en' }, body, head: { appendChild() { } }, getElementById: () => null, createElement: mk } };
  ctx.window = ctx;
  ctx.LowiDesign = { esc: s => String(s), icon: () => '', shell: o => { const r = mk(); r.id = o.id; const col = mk(); ctx._col = col; return { root: r, col }; } };
  ctx.LowiCycle = { enabled: () => true, data: () => cyc, save: () => { saved++; }, markStart: () => true,
    model: () => ({ has: true, day: 3, len: 28, last: '2026-01-01', from: '2026-01-27', to: '2026-01-31', irregular: false, lateBy: 0 }) };
  ctx.LowiCycleCare = { FEELS: [{ id: 'cramps' }, { id: 'tired' }], feelOn: (d, id) => (d.sym || []).includes(id), applyFeel: (d, id) => ({ sym: [id] }) };
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(R('pmos-door.js'), 'utf8'), ctx);
  ctx.LowiPmosDoor.open();
  const shellRoot = body.kids[0];
  assert.ok(ctx.LowiPmosDoor.isOpen());
  const col = ctx._col;
  assert.match(col.innerHTML, /Cycle day/); assert.match(col.innerHTML, /data-v="cramps"/); assert.match(col.innerHTML, /My period started today/);
  assert.doesNotMatch(col.innerHTML, /estrogen|progesterone|follicular|luteal|ovulation/i);
  const btn = { getAttribute: a => (a === 'data-pd' ? 'feel' : 'cramps') };
  shellRoot.on({ target: { closest: () => btn } });
  assert.deepStrictEqual(cyc.days[day], { sym: ['cramps'] }); assert.strictEqual(saved, 1);
  assert.ok(fs.readFileSync(R('door-mode.js'), 'utf8').includes("sc.src = 'pmos-door.js'"));
  assert.match(fs.readFileSync(R('door-mode.js'), 'utf8'), /door\.id === 'pmos'\) keepPmos\(\)/);
  const m = JSON.parse(fs.readFileSync(R('doors/pmos.webmanifest'), 'utf8'));
  assert.strictEqual(m.start_url, '../?door=pmos'); assert.strictEqual(m.short_name, 'PMOS Tracker');
  for (const sz of [180, 192, 512]) assert.ok(fs.existsSync(R('doors/pmos/icon-' + sz + '.png')));
  assert.match(fs.readFileSync(R('pmos/index.html'), 'utf8'), /location\.replace\('\.\.\/\?door=pmos'/);
  assert.ok(fs.readFileSync(R('sw.js'), 'utf8').includes('"pmos-door.js"'));
});
