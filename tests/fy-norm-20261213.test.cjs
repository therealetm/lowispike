'use strict';
/* 13 Dec 2026 (Emmanuel: "The For You page, our For You page. I want you to design it just like the chat, just like the chat, so that it
   feels like the same UI."): every For You post is the Chat's photo post on the norm (fy-norm.css). These guards keep the card on the
   drawing's measures, keep the credit to the original creator, keep the long list light for iPhone Safari (no blur, no glow, no :has())
   and keep + New post off the posts. */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const css = read('fy-norm.css');
const html = read('index.html');
const bare = css.replace(/\/\*[\s\S]*?\*\//g, '');
/* every rule as [selector list, body], also the ones inside @media (the @media line is dropped, its closing brace is skipped) */
function rules(src) {
  const out = [], re = /([^{}]+)\{([^{}]*)\}/g;
  let m;
  while ((m = re.exec(src))) out.push([m[1].trim(), m[2]]);
  return out;
}
const R = rules(bare.replace(/@media[^{]*\{/g, ''));
const CARD = '#fyFeed .fy-slide:not(.fy-end):not(.fyb-slide)';
const body = sel => { const r = R.find(([s]) => s.endsWith(sel)); assert.ok(r, 'rule for ' + sel); return r[1]; };

test('index.html loads fy-norm.css once, on the line right after norm.css, with the same build id', () => {
  assert.equal(html.split('href="fy-norm.css?v=').length, 2);
  const lines = html.split('\n');
  const i = lines.findIndex(l => l.includes('href="norm.css?v='));
  assert.ok(i > 0 && lines[i + 1].includes('href="fy-norm.css?v='), 'fy-norm.css follows norm.css');
  const v = s => (s.match(/\?v=([\w-]+)/) || [])[1];
  assert.equal(v(lines[i + 1]), v(lines[i]));
});

test('every selector carries :not([data-tb-keep]) like norm.css (the True Black rewriter skips them)', () => {
  assert.ok(R.length > 30, 'rules found: ' + R.length);
  for (const [sel] of R) for (const one of sel.split(',')) assert.ok(one.includes('html.rd-p1:not([data-tb-keep])'), 'missing on: ' + one.trim().slice(0, 140));
});

test('a long list stays light on iPhone: no :has(), no backdrop blur, no glow shadow anywhere in fy-norm.css', () => {
  assert.doesNotMatch(bare, /:has\(/);
  for (const [sel, b] of R) {
    assert.doesNotMatch(b, /backdrop-filter:(?!none)/, 'blur in ' + sel.slice(-90));
    assert.doesNotMatch(b, /box-shadow:(?!none)/, 'shadow in ' + sel.slice(-90));
  }
  /* the blur older sheets gave the play button, the rail and the credit pill is switched off inside every post */
  assert.match(css, /#fyFeed \.fy-slide \*\{-webkit-backdrop-filter:none!important;backdrop-filter:none!important\}/);
});

test('one post = one card on the norm: 16 at the sides, radius 20, 12 apart, the chat photo post glass and line', () => {
  assert.match(body('#cmPaneFeed#cmPaneFeed #fyFeed'), /padding:0 var\(--nm-pad,16px\) calc\(var\(--nm-input-h,48px\)\/2 \+ 12px\)!important/);   /* 28 Dec 2026: the last post clears the bar */
  const card = body(CARD);
  assert.match(card, /border-radius:var\(--nm-card-r,20px\)!important/);
  assert.match(card, /margin:0 0 var\(--nm-m,12px\)!important/);
  assert.match(card, /background:linear-gradient\(160deg,rgba\(28,96,104,\.42\),rgba\(10,40,52,\.5\)\)!important/);
  assert.match(card, /border:1px solid rgba\(94,234,212,\.38\)!important/);
  assert.match(card, /overflow:hidden!important/);
  /* the picture fills the card and keeps its 4:5 shape, never taller than the screen leaves room for */
  const pic = body(CARD + '>.fy-bg');
  assert.match(pic, /aspect-ratio:4\/5!important/);
  assert.match(pic, /max-height:max\(240px,calc\(100dvh - 280px/);
  assert.match(pic, /grid-row:1\/4!important/);
});

test('name and details on the lower edge like the chat: no profile picture, the credit line, the round 44 heart at the lower right', () => {
  assert.match(body(CARD + ' .fy-by'), /grid-row:2!important/);
  assert.match(css, /\.fy-by>:not\(b\):not\(\.fy-bot\):not\(\.fy-orig\)\{display:none!important\}/, 'no avatar beside the name');
  const out = body(CARD + ' .fy-out');
  assert.match(out, /grid-row:3!important/);
  assert.match(out, /grid-template-columns:auto minmax\(0,1fr\) var\(--nm-act-h,44px\)!important/);
  const heart = body(CARD + ' .fy-out::after');
  assert.match(heart, /width:var\(--nm-act-h,44px\)!important;height:var\(--nm-act-h,44px\)!important;border-radius:50%!important/);
  assert.match(heart, /rgba\(10,52,58,\.5\)!important/, 'the chat heart\'s teal');
  /* the caption sits under the picture inside the card, three lines at most, so nothing but the play button lies on the video */
  const cap = body(CARD + ' .fy-cap');
  assert.match(cap, /grid-row:4!important/);
  assert.match(cap, /-webkit-line-clamp:3!important/);
});

test('the credit to the original creator stays: the heart is the "Show the creator some love" button that opens the original', () => {
  const out = html.slice(html.indexOf('function fyOut('), html.indexOf('function fyOut(') + 900);
  assert.ok(out.includes('<button class="fy-out" data-tr="open"'), 'one button opens the original');
  assert.ok(out.includes('esc(FYX.note("loveBtn"))') && out.includes('FYX.note("byWho", {who})'), 'the words and the creator name');
  assert.ok(html.includes('(ex ? fyOut(p, ex) : p.url ?'), 'every creator video carries it');
  /* fy-norm.css never hides the credit button, its words or the creator name; only the old ↗ arrow gives way to the heart */
  for (const [sel, b] of R) {
    if (!/display:none/.test(b)) continue;
    for (const one of sel.split(',')) {
      const t = one.trim();
      assert.ok(!/\.fy-out(-t)?(>b|>small)?$/.test(t), 'credit hidden by ' + t);
      if (/\.fy-out/.test(t)) assert.match(t, /\.fy-out>svg:last-child:not\(:first-child\)$/, 'only the arrow: ' + t);
    }
  }
  /* "Follow & like the original" stays readable for VoiceOver (clipped, not removed) */
  assert.match(body(CARD + ' .fy-love'), /clip:rect\(0 0 0 0\)!important/);
});

/* changed 28 Dec 2026 (owner: "the paste link, black bar ... looks weird, it's just not how we do it"): one bar like the chat's, the + sits in it like Send */
test('+ New post sits in the bar at the bottom like Send in the chat, never on a post; the feed slides in behind the bar', () => {
  const fab = body('#cmFeed>.r3f-fab');
  assert.match(fab, /width:40px!important;height:40px!important/);
  assert.match(fab, /border-radius:50%!important/);
  assert.match(fab, /background:#fff!important;color:var\(--nm-primary,#0B2A3A\)!important/);
  assert.match(fab, /right:calc\(var\(--nm-pad,16px\) \+ 4px\)!important;bottom:4px!important/);
  /* the feed ends at the middle of the bar (48 high), so nothing is cut off on an empty strip, and the view reaches the navigation */
  assert.match(body('#cmPaneFeed#cmPaneFeed #fyFeed'), /height:calc\(100% - var\(--nm-input-h,48px\)\/2\)!important/);
  assert.match(css, /\[data-rm-view=fy\]>\.rm-view\{[^}]*height:calc\(100dvh - var\(--rm-vt,72px\) - var\(--nm-nav-h,56px\) - var\(--nm-s,8px\) - env\(safe-area-inset-bottom,0px\)/);
});

test('reduced motion: the + and everything inside a post stop moving', () => {
  const rm = css.slice(css.indexOf('@media (prefers-reduced-motion:reduce)'));
  assert.ok(rm.length > 20);
  assert.match(rm, /#cmFeed>\.r3f-fab\{animation:none!important;transition:none!important\}/);
  assert.match(rm, /#fyFeed \.fy-slide \*\{transition:none!important;animation:none!important\}/);
});

test('the New post page the + opens wears the same norm (teal page, input bar 48 / 24, action buttons 44 / 22, accent switch)', () => {
  const NP = '#sheet#sheet.r3f-sheet.lw-page';
  assert.match(body(NP), /background:linear-gradient\(180deg,#071722 0%,#0B2A3A 55%,#08202c 100%\)!important/);
  assert.match(body(NP + ' .input'), /min-height:var\(--nm-input-h,48px\)!important;[^}]*border-radius:var\(--nm-input-r,24px\)!important/);
  assert.match(body(NP + ' #trPost'), /min-height:var\(--nm-act-h,44px\)!important;[^}]*border-radius:var\(--nm-act-r,22px\)!important/);
  assert.match(body(NP + ' .toggle.on'), /background:var\(--nm-accent,#6FE2D2\)!important/);
});

test('New post keeps one Back: the round X of world-home.js stays away from a page that has its own (13 Dec 2026)', () => {
  /* found on the For You walk: after a link was typed, the bottom-sheet X (#whX, z 300) sat over the page's own "Back" */
  const WH = require('fs').readFileSync(require('path').join(__dirname, '..', 'world-home.js'), 'utf8');
  assert.match(WH, /const own = !!\(hs && hs\.querySelector\('\.pg-back'\)\);/);
  assert.match(WH, /const on = !!\(r \|\| st\.today \|\| w \|\| \(hs && !own\) \|\| away\);/);
});
