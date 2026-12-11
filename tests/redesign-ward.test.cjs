/* Redesign Phase 4 in place (11 Dec 2026, redesign-ward.js): the wardrobe works where it is and reuses the tested paths */
const assert = require('assert'), fs = require('fs'), path = require('path');
const rd = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const JS = rd('redesign-ward.js'), CSS = rd('redesign-ward.css'), HTML = rd('index.html'), P2 = rd('redesign-p2.js');
const t = (n, f) => { try { f(); console.log('ok - ' + n); } catch (e) { console.error('not ok - ' + n); throw e; } };
t('loaded once, after Phase 2', () => { const a = HTML.indexOf('redesign-p2.js'), b = HTML.indexOf('<script src="redesign-ward.js'); assert(a > 0 && b > a); assert.strictEqual(HTML.split('<script src="redesign-ward.js').length, 2); assert.strictEqual(HTML.split('href="redesign-ward.css').length, 2); });
t('Phase 2 hands the wardrobe over, keeps its own as fallback', () => { assert(/LowiWardV3 && W\.LowiWardV3\.on\(\)\) \{ if \(v\) show\(false\); return W\.LowiWardV3\.show\(v\)/.test(P2)); assert(P2.includes('W.LowiWardV3.isOpen())) wardShow(false)')); assert(/lowi\.redesign\.ward/.test(JS) && /rdward/.test(JS)); });
t('settings sit on top, then every widget of Mockup 2', () => { const h = JS.slice(JS.indexOf('function html()')); assert(h.indexOf('settings()') < h.indexOf('wFeel()')); ['wFeel', 'wWater', 'wFast', 'wSleep', 'wMove', 'wShop', 'wBook', 'wKitchen', 'wLib', 'wCreator'].forEach(w => assert(h.indexOf(w + '()') > 0, w)); });
t('actions reuse the tested paths in place', () => { ['doCheckin(v)', "call('LowiSpirit', 'water', v)", "call('LowiHomeBloomsV2', 'undoWater')", "call('LowiFastDoor', 'start')", "call('LowiFastDoor', 'end')", "call('LowiFastDoor', 'setGoal'", "call('LowiSleepDoor', 'setHours'", 'data-mv="quick"', "call('LowiKitchen', 'listAdd'", "call('LowiKitchen', 'listBought'", "call('LowiKitchen', 'listRemove'", 'W.FYV.urlFor', "call('LowiFyEmbed', 'openOut', p)"].forEach(s => assert(JS.includes(s), s)); });
t('Move offers the chair and the bed routines', () => { assert(/\['desk',/.test(JS) && /\['bed',/.test(JS)); });
t('no old pages from the widgets (only Settings, the game and Studio leave)', () => { ['LowiWaterDoor', "'LowiFastDoor', 'open'", "'LowiSleepDoor', 'open'", "'LowiBook', 'open'", "goTab('foryou')"].forEach(s => assert(!JS.includes(s), s)); });
t('nothing new is stored', () => { assert(!/localStorage\.setItem\((?!'lowi\.redesign\.ward')/.test(JS)); });
t('glass look, safe areas, 16px input (no iOS zoom)', () => { assert(/backdrop-filter/.test(CSS) && /safe-area-inset-top/.test(CSS) && /safe-area-inset-bottom/.test(CSS)); assert(/\.w3-add input\{[^}]*font-size:16px/.test(CSS)); });
t('loads in node without a DOM', () => { require('../redesign-ward.js'); });
