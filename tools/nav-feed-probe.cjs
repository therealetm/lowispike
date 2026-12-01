'use strict';
/* 1 Dec 2026: Feed must be a real tab: the same Community menu row (Chat, For You, Circle, Feed) stays on screen and works on
   every tab, in any order, with + Post top right.  node tools/nav-feed-probe.cjs <w> <h> [url|root] [outdir] [lang] */
const H = require('./sim/harness.cjs');
const fs = require('fs');
(async () => {
  const w = +process.argv[2] || 390, h = +process.argv[3] || 844, where = process.argv[4] || '.', out = process.argv[5] || '/tmp/nav-feed', lang = process.argv[6] || 'en';
  fs.mkdirSync(out, { recursive: true });
  const o = { engine: 'chromium', members: 6, messages: 6, probe: false, lang, viewport: { width: w, height: h } }; if (/^https?:/.test(where)) o.url = where; else o.root = where;
  const R = await H.open(o), P = R.page, tag = w + 'x' + h + '-' + lang;
  const errs = []; P.on('pageerror', e => errs.push(String(e).slice(0, 200)));
  await R.ctx.addInitScript(a => { try { localStorage.setItem('lowispike.lang', a.l); localStorage.setItem('lowispike.community.tabs', ''); } catch (e) { } }, { l: lang }).catch(() => {});
  const res = []; const ok = (n, p, i) => { res.push(!!p); console.log((p ? 'PASS ' : 'FAIL ') + n + (i !== undefined ? ' ' + JSON.stringify(i).slice(0, 700) : '')); };
  await R.goto(); await H.sleep(6000);
  console.log('build', await P.evaluate(() => (document.querySelector('meta[name="lowi-build"]') || {}).content || ''));
  await P.evaluate(() => window.goTab('foryou'));
  await P.waitForSelector('#tab-foryou.active .rm-tabs .rm-tab', { timeout: 30000 }).catch(() => {});
  await H.sleep(800);
  const st = () => P.evaluate(() => {
    const b = document.querySelector('#tab-foryou .rm-bar'); if (!b) return { nobar: true };
    const tabs = [...b.querySelectorAll('.rm-tab')];
    const q = e => { const r = e.getBoundingClientRect(); return [Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height)]; };
    /* is the bar really visible on top: the element at each tab's centre is that tab */
    const hit = tabs.map(t => { const r = t.getBoundingClientRect(); const e = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return !!(e && t.contains(e)); });
    const post = b.querySelector('.rm-post'); let postHit = false; if (post) { const r = post.getBoundingClientRect(); const e = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); postHit = !!(e && post.contains(e)); }
    const sh = document.getElementById('sheetwrap');
    return { tabs: tabs.map(t => t.dataset.rm), sel: tabs.filter(t => t.getAttribute('aria-selected') === 'true').map(t => t.dataset.rm), hit, postHit,
      bar: q(b), post: post ? q(post) : null, view: window.LowiRoomsUI && LowiRoomsUI.view(), pv: document.getElementById('cmPaneChat') && document.getElementById('cmPaneChat').getAttribute('data-rm-view'),
      sheet: !!(sh && (sh.classList.contains('show') || sh.classList.contains('open') || getComputedStyle(sh).display !== 'none' && getComputedStyle(sh).visibility !== 'hidden' && sh.getBoundingClientRect().height > 0 && getComputedStyle(sh).opacity !== '0')),
      feedPane: (() => { const f = document.querySelector('#cmPaneChat .rm-feed'); return f ? { vis: f.getBoundingClientRect().height > 0 && getComputedStyle(f).display !== 'none', prof: !!f.querySelector('#fyProf'), txt: f.innerText.slice(0, 80) } : null; })(),
      fyVis: (() => { const f = document.querySelector('#cmPaneChat .rm-fy'); return !!(f && f.getBoundingClientRect().height > 0 && getComputedStyle(f).display !== 'none'); })() };
  });
  const go = async (k) => { await R.tap('#tab-foryou .rm-tab[data-rm="' + k + '"]'); await H.sleep(1600); return st(); };
  const want = { chat: 'chat', fy: 'fy', room: 'room', feed: 'feed' };
  const orders = [['fy', 'feed', 'chat', 'feed', 'room', 'feed', 'fy'], ['feed', 'feed', 'room', 'chat', 'fy', 'feed', 'room'], ['chat', 'fy', 'room', 'feed', 'chat', 'feed', 'fy', 'feed']];
  let n = 0;
  for (let oi = 0; oi < orders.length; oi++) {
    for (const k of orders[oi]) {
      const r = await go(k); n++;
      const good = !r.nobar && r.tabs.length === 4 && r.sel.join() === want[k] && r.hit.every(Boolean) && r.postHit && !r.sheet && (k !== 'feed' || (r.feedPane && r.feedPane.vis && r.feedPane.prof));
      ok(n + ' ' + k, good, r);
      if (oi === 0) await R.shot(out + '/' + n + '-' + k + '-' + tag + '.png');
    }
  }
  /* Ranking (from Circle) keeps the row and lights Circle */
  await go('room');
  const rk = await P.evaluate(() => { try { LowiRoomsUI.showView('rank'); return true; } catch (e) { return String(e); } }); await H.sleep(1500);
  let r = await st(); ok('ranking keeps the row, Circle lit', rk === true && r.sel.join() === 'room' && r.hit.every(Boolean), r);
  await R.shot(out + '/ranking-' + tag + '.png');
  r = await go('feed'); ok('feed from ranking', r.sel.join() === 'feed' && r.feedPane && r.feedPane.vis, r);
  /* + Post from Feed opens New post, closing it goes back to Feed with the row */
  await R.tap('#tab-foryou .rm-post'); await H.sleep(1800);
  const postOpen = await P.evaluate(() => !!document.querySelector('#sheet.r3f-sheet, .r3f-post'));
  ok('+ opens New post from Feed', postOpen);
  await R.shot(out + '/post-' + tag + '.png');
  await P.evaluate(() => { try { (document.querySelector('#sheet [data-act="close-sheet"]') || {}).click(); } catch (e) { } }); await H.sleep(1500);
  r = await st(); ok('back from New post: Feed and row still there', r.sel.join() === 'feed' && r.hit.every(Boolean) && !r.sheet, r);
  ok('no page errors', !errs.length, errs);
  await R.close();
  console.log(res.every(Boolean) ? 'ALL PASS' : 'SOME FAIL ' + res.filter(x => !x).length); process.exit(res.every(Boolean) ? 0 : 1);
})().catch(e => { console.error(e); process.exit(2); });
