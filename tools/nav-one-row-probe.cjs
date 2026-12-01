'use strict';
/* 1 Dec 2026: one Community menu row (For You, Chat, Circle, Feed) + round Post and profile buttons; no circle row in For You.
   node tools/nav-one-row-probe.cjs <w> <h> [url|root] [outdir] [lang]   (fake Supabase via tools/sim/harness.cjs) */
const H = require('./sim/harness.cjs');
const fs = require('fs');
(async () => {
  const w = +process.argv[2] || 390, h = +process.argv[3] || 844, where = process.argv[4] || '.', out = process.argv[5] || '/tmp/nav-one-row', lang = process.argv[6] || 'en';
  fs.mkdirSync(out, { recursive: true });
  const o = { engine: 'chromium', members: 6, messages: 6, probe: false, lang, viewport: { width: w, height: h } }; if (/^https?:/.test(where)) o.url = where; else o.root = where;
  const R = await H.open(o), P = R.page, tag = w + 'x' + h + '-' + lang;
  const errs = []; P.on('pageerror', e => errs.push(String(e).slice(0, 200)));
  await R.ctx.addInitScript(a => { try { localStorage.setItem('lowispike.lang', a.l); localStorage.setItem('lowispike.community.tabs', ''); } catch (e) { } }, { l: lang }).catch(() => {});
  const res = []; const ok = (n, p, i) => { res.push(!!p); console.log((p ? 'PASS ' : 'FAIL ') + n + (i !== undefined ? ' ' + JSON.stringify(i).slice(0, 600) : '')); };
  await R.goto(); await H.sleep(6000);
  console.log('build', await P.evaluate(() => (document.querySelector('meta[name="lowi-build"]') || {}).content || ''));
  await P.evaluate(() => window.goTab('foryou'));
  await P.waitForSelector('#tab-foryou.active .rm-tabs .rm-tab', { timeout: 30000 }).catch(() => {});
  await H.sleep(800);
  await R.tap('#tab-foryou .rm-tab[data-rm="fy"]'); await H.sleep(2500);
  const bar = () => P.evaluate(() => {
    const b = document.querySelector('#tab-foryou .rm-bar'), tabs = [...b.querySelectorAll('.rm-tab')];
    const rect = e => { const q = e.getBoundingClientRect(); return [Math.round(q.left), Math.round(q.top), Math.round(q.width), Math.round(q.height)]; };
    return { tabs: tabs.map(t => t.dataset.rm + ':' + t.textContent), sel: tabs.filter(t => t.getAttribute('aria-selected') === 'true').map(t => t.dataset.rm),
      clipped: tabs.filter(t => t.scrollWidth > t.clientWidth + 1).map(t => t.dataset.rm),
      btns: [...b.querySelectorAll('.rm-top > .rm-pf')].map(x => x.className + '|' + x.getAttribute('aria-label') + '|' + rect(x).join(',')),
      over: b.querySelector('.rm-top').scrollWidth > b.querySelector('.rm-top').clientWidth + 1, vw: innerWidth,
      toolsRow: !!document.querySelector('#fyFeed .fy-tools'), view: window.LowiRoomsUI && LowiRoomsUI.view(),
      s0: (() => { const s = document.querySelector('#fyFeed .fy-slide'); return s ? rect(s) : null; })() };
  });
  let r = await bar();
  ok('1 one row: For You, Chat, Circle, Feed', r.tabs.map(t => t.split(':')[0]).join() === 'chat,fy,room,feed' || r.tabs.map(t => t.split(':')[0]).join() === 'fy,chat,room,feed', r.tabs);
  ok('2 For You selected, no circle row, first post at the top of the feed', r.view === 'fy' && r.sel.join() === 'fy' && !r.toolsRow, { sel: r.sel, toolsRow: r.toolsRow, s0: r.s0 });
  ok('3 + Post then profile on the right, nothing clipped or overflowing', r.btns.length === 2 && /rm-post/.test(r.btns[0]) && /rm-menu-btn/.test(r.btns[1]) && !r.clipped.length && !r.over, r);
  await R.shot(out + '/1-foryou-' + tag + '.png');
  await R.tap('#tab-foryou .rm-tab[data-rm="room"]'); await H.sleep(2000);
  r = await bar(); ok('4 Circle tab opens Circle and lights up', r.sel.join() === 'room' && !r.view, { sel: r.sel, view: r.view });
  await R.shot(out + '/2-circle-' + tag + '.png');
  await R.tap('#tab-foryou .rm-tab[data-rm="chat"]'); await H.sleep(2000);
  r = await bar(); ok('5 Chat tab opens Chat', r.sel.join() === 'chat', { sel: r.sel });
  await R.shot(out + '/3-chat-' + tag + '.png');
  await R.tap('#tab-foryou .rm-tab[data-rm="feed"]'); await H.sleep(1800);
  const feedOpen = await P.evaluate(() => !!document.querySelector('#fyProf'));
  ok('6 Feed opens My posts', feedOpen);
  await R.shot(out + '/4-feed-' + tag + '.png');
  await P.evaluate(() => { try { document.querySelector('[data-act="close-sheet"]').click(); } catch (e) { } }); await H.sleep(1200);
  await R.tap('#tab-foryou .rm-post'); await H.sleep(1800);
  const postOpen = await P.evaluate(() => !!document.querySelector('#sheet.r3f-sheet, .r3f-post'));
  ok('7 + opens New post', postOpen);
  await R.shot(out + '/5-post-' + tag + '.png');
  ok('8 no page errors', !errs.length, errs);
  await R.close();
  console.log(res.every(Boolean) ? 'ALL PASS' : 'SOME FAIL'); process.exit(res.every(Boolean) ? 0 : 1);
})().catch(e => { console.error(e); process.exit(2); });
