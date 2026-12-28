'use strict';
/* 1 Dec 2026 (Emmanuel: "When I click on one of my pictures in my profile ... it doesn't open. I can't click on it like BeReal and swipe
   through it" / "It just does this what I don't need"): a tap on a My posts tile used to close My posts (Circle showed) and open the
   Your post sheet. Now it opens the post full screen over My posts, swipes through the same tab in grid order, and the post options
   moved into the viewer's ··· menu, which never closes My posts. */
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const fnSrc = (src, head) => { const i = src.indexOf(head); assert.ok(i >= 0, head); let d = 0, j = src.indexOf('{', i);
  for (let k = j; k < src.length; k++) { const c = src[k]; if (c === '{') d++; else if (c === '}') { d--; if (!d) return src.slice(i, k + 1); } } return src.slice(i); };

test('a tile opens the viewer at its own place in the grid, not the Your post sheet', () => {
  const ls = fnSrc(html, 'function listSheet(kind');
  assert.match(ls, /' data-tr="pv-open" data-k="' \+ kind \+ '" data-i="' \+ i \+ '"/);
  assert.match(ls, /const tile = \(p, i\) =>/);
  assert.match(ls, /list\.map\(tile\)/, 'map passes the grid index');
  assert.doesNotMatch(ls, /data-tr="post-menu"/, 'no menu sheet on tap');
  assert.match(ls, /PV\.kind = kind; PV\.list = list;/, 'the viewer walks the same list, in grid order');
  assert.match(html, /case "pv-open": if \(e\.target\.closest\("\.fy-lbtn"\)\) break; if \(savedMealOpen\(b\.dataset\.id\)\) break; pvOpen\(b\.dataset\.k, \+b\.dataset\.i\); break;/); /* changed 28 Dec 2026: a meal kept from the stats popup opens as a meal page */
  assert.match(ls, /profEdit \? ' data-tr="prof-x"/, 'Edit mode still deletes on tap');
});

test('the viewer sits over My posts and never closes it', () => {
  const open = fnSrc(html, 'function pvOpen(kind, i, menu)');
  assert.match(open, /el\.id = "fyPv"; el\.setAttribute\("role", "dialog"\); el\.setAttribute\("aria-modal", "true"\)/, 'a modal layer, so the sheet Escape/back skips it');
  assert.match(open, /\$\("#sheetwrap"\)\.parentNode/, 'inside the app frame, above the sheet');
  assert.doesNotMatch(open, /closeSheet|openSheet/);
  const pvDo = fnSrc(html, 'function pvDo(a, btn)');
  assert.doesNotMatch(pvDo, /closeSheet|openSheet/, 'Only me / Share / Delete keep My posts open');
  assert.doesNotMatch(fnSrc(html, 'function pvMenu()'), /closeSheet|openSheet|data-tr=/, 'its own menu, not the global handlers that close My posts');
  assert.match(html, /#fyPv\{position:absolute;inset:0;z-index:450;/, 'over the sheet (400), under the toast (9000)');
});

test('swipe left/right through the posts, X, swipe down or Escape closes', () => {
  assert.match(html, /#fyPv \.pv-track\{[^}]*scroll-snap-type:x mandatory/);
  assert.match(html, /#fyPv \.pv-pg\{[^}]*scroll-snap-stop:always/, 'one post per swipe');
  const bind = fnSrc(html, 'function pvBind(el)');
  assert.match(bind, /Math\.round\(tr\.scrollLeft \/ w\)/);
  assert.match(bind, /if \(dy > 120 \|\| v > 0\.6\)/, 'swipe down closes');
  assert.match(bind, /if \(a === "close"\) \{ pvClose\(\); return; \}/);
  assert.match(html, /if \(e\.key === "Escape"\) \{ e\.preventDefault\(\); e\.stopImmediatePropagation\(\); if \(PV\.menu\) pvMenuClose\(\); else pvClose\(\);/);
  assert.match(fnSrc(html, 'function pvBuild()'), /tr\.scrollLeft = PV\.i \* tr\.clientWidth/, 'opens on the tapped post');
});

test('the page shows only what the post already has', () => {
  const pg = fnSrc(html, 'function pvPage(p, k)');
  /* changed 13 Dec 2026 (Emmanuel: "We don't want any timestamp ... no timestamp to when the person sent a message or an image"): no date */
  assert.doesNotMatch(pg, /ago\(p\.ts\)/, 'no date on the post');
  assert.match(pg, /n > 0 \? '<span class="pv-likes">'/, 'likes only when there are any');
  assert.match(pg, /\(cap \? '<p class="pv-cap"/, 'a caption only when there is one');
  const md = fnSrc(html, 'function pvMedia(p)');
  assert.match(md, /LowiCarousel\.slidesOf\(p\)/, 'a carousel swipes inside its page, with dots');
  assert.match(md, /class="pv-img pv-v"/, 'videos play in the viewer');
  assert.match(html, /#fyPv \.pv-img\{[^}]*object-fit:contain/, 'the whole photo, never cropped');
  assert.match(html, /window\.FYV = \{bgHTML, urlFor,/);
});

test('the options moved into ··· (and a long-press on your own tile)', () => {
  const m = fnSrc(html, 'function pvMenu()');
  assert.match(m, /data-do="only-me"/); assert.match(m, /data-do="share"/); assert.match(m, /data-do="del"/);
  assert.match(m, /data-do="unsave"/, 'Saved: remove from Saved');
  const d = fnSrc(html, 'function pvDo(a, btn)');
  assert.match(d, /if \(PV\.arm !== id\) \{ PV\.arm = id;/, 'delete asks once more');
  assert.match(d, /LOWI_CLOUD\.unpublish\(id\)/);
  assert.match(fnSrc(html, 'function pvRefresh()'), /listSheet\(PV\.kind\)/, 'the grid under it updates');
  assert.match(html, /pvOpen\(t\.dataset\.k, \+t\.dataset\.i, true\); \}, 480\)/, 'long-press opens it with the options up');
  for (const s of ['Delete post', 'Delete video', 'Show in For You', 'Sound on']) assert.match(html, new RegExp('\\["' + s + '", "[^"]+", "[^"]+"\\]'), s + ' is translated');
});

test('only the post on screen and its neighbours hold pictures (iPhone crash, 2 Dec 2026)', () => {
  const b = fnSrc(html, 'function pvBuild()');
  assert.match(b, /pvNear\(k\) \? pvPage\(p, k\) : pvShell\(p, k\)/, 'far posts start as empty pages');
  assert.doesNotMatch(b, /PV\.list\.map\(pvPage\)/, 'never every post at once');
  assert.match(fnSrc(html, 'function pvNear(k)'), /Math\.abs\(k - PV\.i\) <= 1/);
  const w = fnSrc(html, 'function pvWindow()');
  assert.match(w, /want \? pvPage\(p, k\) : pvShell\(p, k\)/, 'fills near pages and empties far ones');
  assert.doesNotMatch(fnSrc(html, 'function pvShell(p, k)'), /<img|<video/);
  assert.match(fnSrc(html, 'function pvBind(el)'), /pvWindow\(\); pvPaint\(\);/, 'follows the swipe');
});
