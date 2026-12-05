'use strict';
/* Dec 5 2026: look at Home Misty's drawing and the world canvas, for the Studio call screen snapshot. */
const H = require('./sim/harness.cjs');
const target = process.argv[2] || '.';
(async () => {
  const o = { engine: 'chromium', members: 4, messages: 4, probe: false, lang: 'en', viewport: { width: 390, height: 844 } };
  if (/^https?:/.test(target)) o.url = target; else o.root = target;
  const R = await H.open(o); const P = R.page; const sleep = H.sleep;
  await R.goto(); await sleep(12000);
  await P.evaluate(() => { try { LowiR2.closeAll(); } catch (e) { } const g = document.getElementById('r2gate'); if (g) g.remove(); });
  await sleep(1500);
  await P.evaluate(() => { try { LowiMistySnap.svgNow(); LowiMistySnap.bgNow(); } catch (e) { } });
  await sleep(2500);
  const info = await P.evaluate(() => {
    const b = document.getElementById('spBubble'), sv = b && b.querySelector('svg.tmg-plant');
    const cv = document.querySelector('canvas');
    let snap = null;
    try { const p = window.LowiMistySnap; snap = p ? p.read() : null; } catch (e) { }
    return { bub: !!b, svgLen: sv ? sv.outerHTML.length : 0, cls: sv ? sv.getAttribute('class') : '', head: sv ? sv.outerHTML.slice(0, 600) : '', canv: cv ? [cv.id, cv.width, cv.height] : null,
      snap: snap ? { svg: (snap.svg || '').length, bg: (snap.bg || '').length, at: snap.at } : null };
  });
  console.log(JSON.stringify(info, null, 1));
  await P.screenshot({ path: '/tmp/home.png' });
  require('fs').writeFileSync('/tmp/mistysnap.json', await P.evaluate(() => localStorage.getItem('lowispike.mistysnap.v1') || ''));
  await R.close();
})().catch(e => { console.error('BROKEN', e.stack); process.exit(2); });
