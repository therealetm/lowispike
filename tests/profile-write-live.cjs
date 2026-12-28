/* 28 Dec 2026: does the app write an existing profile row as an update (PATCH) with its real XP, and create only a missing one?
   The real app on a local server, a fixture account, every outside request answered here or aborted. Usage: node tests/profile-write-live.cjs <has|none> (has: the row exists; none: it does not) */
const http = require('http'), fs = require('fs'), path = require('path'), { chromium } = require('playwright');
const ROOT = path.join(__dirname, '..'), MODE = process.argv[2] || 'has';
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.webmanifest': 'application/json' };
const srv = http.createServer((q, r) => { let u = decodeURIComponent(q.url.split('?')[0]); if (u === '/') u = '/index.html'; fs.readFile(path.join(ROOT, u), (e, b) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'Content-Type': TYPES[path.extname(u)] || 'application/octet-stream' }); r.end(b); }); });
const UID = '00000000-0000-4000-8000-00000000c0c0';
srv.listen(0, async () => { const port = srv.address().port;
  const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' });
  const seen = [], asked = new Set();
  await ctx.route(u => !/^http:\/\/localhost:/.test(String(u)), r => { const q = r.request(), m = q.method();
    if (/\/rest\/v1\/profiles/.test(q.url()) && (m === 'POST' || m === 'PATCH')) { let b = null; try { b = JSON.parse(q.postData() || 'null'); } catch (e) { }
      seen.push({ m, xp: b && b.xp, lv: b && b.lv, id: b && 'id' in b, q: q.url().split('?')[1] || '' });
      return r.fulfill({ status: m === 'PATCH' ? 200 : 201, contentType: 'application/json', body: m === 'PATCH' ? (MODE === 'has' ? JSON.stringify([{ id: UID }]) : '[]') : '' }); }
    const u = q.url(), J = (b, st) => r.fulfill({ status: st || 200, contentType: 'application/json', headers: { 'content-range': '*/0' }, body: JSON.stringify(b) });
    const USER = { id: UID, aud: 'authenticated', role: 'authenticated', email: 'fixture@example.invalid', is_anonymous: false, user_metadata: {}, app_metadata: {} };
    if (/supabase\.co\/auth\/v1\/user/.test(u)) return J(USER);
    if (/supabase\.co\/auth\/v1\/token/.test(u)) return J({ access_token: 'local.fixture.token', refresh_token: 'local-fixture', token_type: 'bearer', expires_in: 86400, expires_at: Math.floor(Date.now() / 1000) + 86400 * 30, user: USER });
    if (/supabase\.co\/rest\/v1\/rpc\//.test(u)) return J(null);
    if (/supabase\.co\/rest\/v1\//.test(u)) { asked.add(m + ' ' + u.split('/rest/v1/')[1].split('?')[0]); return m === 'GET' || m === 'HEAD' ? J([]) : J([], 201); }
    if (/supabase\.co\/functions\/v1\//.test(u)) return J({});
    r.abort(); });
  await ctx.addInitScript(([UID]) => { try {
    window.WebSocket = class { constructor() { this.readyState = 3; setTimeout(() => { try { this.onerror && this.onerror({}); this.onclose && this.onclose({}); } catch (e) { } }, 0); } send() { } close() { } addEventListener() { } removeEventListener() { } };   /* nothing reaches the live realtime server */
    sessionStorage.setItem('lowi.a2hs.x', '1'); localStorage.setItem('lowi.news.seen', '99999'); localStorage.setItem('lowi.gate', 'done'); localStorage.setItem('lowispike.lang', 'en');
    localStorage.setItem('lowi.auth', JSON.stringify({ access_token: 'local.fixture.token', refresh_token: 'local-fixture', token_type: 'bearer', expires_in: 86400, expires_at: Math.floor(Date.now() / 1000) + 86400 * 30, user: { id: UID, aud: 'authenticated', role: 'authenticated', email: 'fixture@example.invalid', is_anonymous: false } }));
    localStorage.setItem('lowispike.tutorial.v1', JSON.stringify({ done: true }));
    if (!sessionStorage.getItem('seeded')) { sessionStorage.setItem('seeded', '1'); localStorage.setItem('lowispike.v2', JSON.stringify({ setupDone: true, onboarded: true, xp: 5200, ledger: [], lang: 'en', user: { name: 'Lena', bday: '1990-03-01' } })); }
  } catch (e) { } }, [UID]);
  const page = await ctx.newPage(); const errs = [];
  page.on('pageerror', e => errs.push(e.message.slice(0, 160)));
  await page.goto('http://localhost:' + port + '/index.html', { waitUntil: 'load', timeout: 90000 });
  await page.waitForTimeout(16000);
  const st = await page.evaluate(() => { try { return { live: !!(window.LOWI_CLOUD_X && LOWI_CLOUD_X.state().live), xp: JSON.parse(localStorage.getItem('lowispike.v2')).xp }; } catch (e) { return String(e); } });
  console.log(MODE, JSON.stringify(seen), JSON.stringify(st), [...asked].slice(0, 14).join(', '), 'errors:', errs.length, errs.slice(0, 2).join(' | '));
  await browser.close(); srv.close(); });
