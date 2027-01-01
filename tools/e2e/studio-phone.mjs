/* The Studio page in a phone-size browser on the real server code (studio-world.mjs): helpers for walks. Playwright is found where it is installed. */
import http from 'http'; import fs from 'fs'; import path from 'path'; import { createRequire } from 'module'; import { world, assistant, PEOPLE } from './studio-world.mjs'; import { brain } from './studio-brain.mjs';
const { chromium } = createRequire('/opt/node22/lib/node_modules/')('playwright'), REPO = (process.env.REPO || process.cwd()).replace(/\/$/, '');
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg', '.webp': 'image/webp', '.woff2': 'font/woff2' };
export async function phone(o = {}) {
  o = { who: 'lena', lang: 'en', vw: 390, vh: 844, ...o };
  const w = await world({ log: !!process.env.LOG, google: o.google, slow: o.slow, extra: async (req, u, buf) => {
    if (u.pathname === '/functions/v1/member') { const q = JSON.parse(String(buf || '') || '{}'), M = o.price ||= { cents: 9900, currency: 'eur', list: 0 }; if (q.action === 'price') { M.cents = Math.round(q.amount * 100); M.currency = q.currency; return [200, { ok: true, saved: true, cents: M.cents, currency: M.currency }]; } if (q.action === 'list') { M.list = q.clear ? 0 : Math.round(q.amount * 100); return [200, { ok: true, list: M.list }]; } return [200, { ok: true, member: o.who === 'lena' || o.who === 'tom', owner: o.who === 'owner', open: false, ...M }]; }
    return u.pathname.startsWith('/functions/v1/') ? [200, { ok: false }] : null; } });
  const srv = http.createServer((req, res) => { let p = decodeURIComponent(req.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; const f = path.join(REPO, p); if (!f.startsWith(REPO)) return res.writeHead(403).end();
    fs.readFile(f, (e, b) => { if (e) return res.writeHead(404).end('nf'); res.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-store' }); res.end(b); }); });
  await new Promise((r) => srv.listen(0, '127.0.0.1', r)); const port = srv.address().port;
  const browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required', '--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'] });
  const ctx = await browser.newContext({ viewport: { width: o.vw, height: o.vh }, deviceScaleFactor: o.dsf || 1, isMobile: true, hasTouch: true, locale: { de: 'de-DE', es: 'es-ES' }[o.lang] || 'en-US', permissions: ['clipboard-read', 'clipboard-write', 'camera', 'microphone'], serviceWorkers: 'block' });
  const asked = [];   /* every address the phone itself asked for */
  await ctx.route('**/*', async (route) => {
    const req = route.request(), u = new URL(req.url()); if (u.hostname === '127.0.0.1') return route.continue(); asked.push(u.hostname);
    if (u.hostname !== 'vnfwmifmsfecascwaody.supabase.co') return route.abort();
    try {
      const h = { ...req.headers() }; delete h.origin; delete h.host; delete h['content-length'];
      const r = await w.F0(w.base + u.pathname + u.search, { method: req.method(), headers: h, body: ['GET', 'HEAD'].includes(req.method()) ? undefined : req.postDataBuffer() || undefined });
      const H = Object.fromEntries(r.headers); delete H['content-encoding']; delete H['content-length']; delete H['transfer-encoding']; H['access-control-allow-origin'] = '*'; H['access-control-allow-headers'] = '*';
      return route.fulfill({ status: r.status, headers: H, body: Buffer.from(await r.arrayBuffer()) }).catch(() => {});
    } catch (e) { return route.abort().catch(() => {}); }
  });
  const page = await ctx.newPage(), errs = []; page.on('pageerror', (e) => errs.push(String(e && e.message || e))); page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource|net::ERR/.test(m.text())) errs.push('console: ' + m.text()); });
  const far = Math.floor(Date.now() / 1000) + 86400 * 30, id = PEOPLE[o.who];
  await ctx.addInitScript(({ o, id, far, seed }) => { try { if (sessionStorage.getItem('__walk')) return; sessionStorage.setItem('__walk', '1'); localStorage.setItem('lowispike.lang', o.lang);
    localStorage.setItem('lowi.auth', JSON.stringify({ access_token: 'tok-' + o.who, token_type: 'bearer', expires_in: 86400 * 30, expires_at: far, refresh_token: 'r', user: { id, aud: 'authenticated', role: 'authenticated', email: o.who + '@lowi.example', is_anonymous: false, app_metadata: {}, user_metadata: {} } }));
    localStorage.setItem('lowi.studio.accounts.v1', JSON.stringify(seed)); Object.entries(o.ls || {}).forEach(([k, v]) => localStorage.setItem(k, v)); } catch (e) { } },
  { o: { lang: o.lang, who: o.who, ls: o.ls || {} }, id, far, seed: { t: Date.now(), cur: 'a1', list: [{ id: 'a1', name: 'Lena', handle: '@lena.kocht.example', bio: 'Simple soups after work', about: 'I write short. Dry humour. I never shout.', lang: o.lang, mode: 'clip', inspo: [], drafts: [], liked: [], ts: 1 }], swipe: SWIPE } });
  const me = { page, ctx, browser, w, errs, asked, url: 'http://127.0.0.1:' + port + '/studio/', muse: null,
    shot: (n) => page.screenshot({ path: (process.env.SHOTS || '.') + '/' + n + '.png' }),
    /* the person pasted the sentence to their assistant: it opens the address in it */
    paste: async (opt) => { const t = await page.evaluate(() => navigator.clipboard.readText()), m = /https?:\/\/\S+\/functions\/v1\/\S+?(?=[\s"]|$)/.exec(t); me.said = t; if (!m) throw new Error('no address in: ' + t); me.muse = assistant(m[0].replace(/[.,]$/, ''), (opt && opt.brain) || brain, { wait: 20, idle: 300, pace: 700, ...(opt || {}) }); return t; },
    close: async () => { if (me.muse) me.muse.on = false; await browser.close(); srv.close(); await w.close(); } };
  return me;
}
export const SWIPE = [['tom.bakes', 'the bread that changed my mornings', 'I burned the rice and invented dinner', 2400000], ['ana.moves', 'my 5 minute reset', 'my grandma never measured anything and she was right', 810000], ['sam.fixes', 'the drawer trick', 'nobody told me soup could taste like a holiday', 96000], ['marco.cooks', 'sunday sauce', 'I cooked for one and ate for three', 51000]]
  .map((x, i) => ({ id: 'V' + (i + 1), ts: 9 - i, src: 'share', link: 'https://www.tiktok.com/@' + x[0] + '.example/video/700000000000000000' + (i + 1), creator: x[0].split('.')[0] + ' @' + x[0] + '.example', handle: '@' + x[0] + '.example', views: x[3], caption: x[1], hook: x[2], onscreen: x[2], transcript: 'so ' + x[2] + '. i cut one carrot and one onion, i forgot the salt twice and they still asked for more. make it tonight and tell me what they say.', transcribed: true, strategy: [], why: '' }));
