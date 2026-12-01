'use strict';
/* Dec 1 2026 picture board: screenshot of the Scan chooser at a size, and of the Barcode / Food name fields.
   node tools/shot-scan-board.cjs <w> <h> [url|root] [outprefix] [lang] */
const H = require('./sim/harness.cjs');
(async () => {
  const w = +process.argv[2] || 390, h = +process.argv[3] || 844, where = process.argv[4] || '.', out = process.argv[5] || '/tmp/board', lang = process.argv[6] || 'de';
  const o = { engine: process.env.ENG || 'chromium', members: 6, messages: 6, probe: false, lang }; if (/^https?:/.test(where)) o.url = where; else o.root = where;
  const R = await H.open(o), P = R.page;
  await P.setViewportSize({ width: w, height: h });
  await R.ctx.addInitScript(l => { try { localStorage.setItem('lowispike.lang', l); localStorage.setItem('lowi.lang', l); } catch (e) { } }, lang);
  await R.goto(); await H.sleep(5000);
  await P.evaluate(() => { try { LowiDex.scan("cam"); } catch (e) { window.__err = String(e); } }); await H.sleep(1800);
  const info = await P.evaluate(() => { const b = document.querySelector('.b3-pchoose'); const t = [...document.querySelectorAll('.b3-popt')].map(x => { const r = x.getBoundingClientRect(); return { cls: x.className, label: x.innerText.replace(/\s+/g, ' ').trim(), w: Math.round(r.width), h: Math.round(r.height), x: Math.round(r.left), y: Math.round(r.top) }; }); return { build: (document.querySelector('meta[name="lowi-build"]') || {}).content, err: window.__err, board: !!b, tiles: t }; });
  console.log(JSON.stringify(info));
  await R.shot(out + '-board.png');
  for (const k of ['pickbc', 'pickname']) {
    await P.evaluate(k => { const b = document.querySelector('[data-b3="' + k + '"]'); if (b) b.click(); }, k); await H.sleep(900);
    const vis = await P.evaluate(() => ['#b3BcF', '#b3NmF'].map(s => { const e = document.querySelector(s); return s + ':' + (e && getComputedStyle(e).display !== 'none' && e.offsetHeight > 0); }));
    console.log(k, JSON.stringify(vis));
    await R.shot(out + '-' + k + '.png');
    await P.evaluate(() => { const b = document.querySelector('[data-b3="pickback"]'); if (b) b.click(); }); await H.sleep(700);
  }
  if (R.errs.length) console.log('ERRS', JSON.stringify(R.errs.slice(0, 5)));
  await R.close();
})().catch(e => { console.error(e); process.exit(1); });
