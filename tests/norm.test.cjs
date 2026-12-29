'use strict';
/* 13 Dec 2026 (Emmanuel, technical product designer, with a technical drawing of the four rooms: "alles ist Geometrie und alles muss
   perfekt genormt sein"): the measures live in one place (norm.css; the Studio page mirrors them in studio/hub.css). */
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const R = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const css = R('norm.css'), html = R('index.html'), hub = R('studio/hub.css'), chat = R('community-chat.js'), sf = R('studio-frame.js');
const tok = n => { const m = css.match(new RegExp('--nm-' + n + ':([^;}]+)')); return m ? m[1].trim() : null; };
test('the measures of the drawing, as tokens', () => {
  const want = { pad: '16px', s: '8px', m: '12px', l: '16px', 'card-r': '20px', 'input-h': '48px', 'input-r': '24px', 'nav-h': '56px', 'nav-r': '28px', 'tab-h': '40px', 'tab-r': '20px', 'chip-h': '32px', 'chip-r': '16px', 'act-h': '44px', 'act-r': '22px', primary: '#0B2A3A', active: '#1A3D4A', accent: '#6FE2D2', text: '#FFFFFF' };
  for (const k in want) assert.equal(tok(k), want[k], k);
  assert.equal(tok('glass'), 'rgba(11,42,58,.6)', 'primary at 60 %');
  assert.equal(tok('blur'), 'blur(24px) saturate(1.2)', 'frosted glass: blur 20 to 30, saturation 120 %');
});
test('loaded once, after the redesign sheets; the Dark look does not repaint it', () => {
  assert.equal(html.split('href="norm.css?v=').length, 2);
  assert.ok(html.indexOf('href="norm.css?v=') > html.indexOf('href="redesign-ward.css?v='));
  for (const rule of css.replace(/\/\*[\s\S]*?\*\//g, '').split('}')) { const sel = rule.split('{')[0].trim(); if (!sel || sel.startsWith('@')) continue; assert.match(sel, /data-tb-keep/, 'every rule is kept from the colour rewriter: ' + sel.slice(0, 60)); }
});
test('input bar 48 / 24 and navigation 56 / 28, full width with 16 at the sides, 8 apart', () => {
  assert.match(css, /#rdDock\{padding-left:var\(--nm-pad\)!important;padding-right:var\(--nm-pad\)!important/);
  assert.match(css, /#rdDock \.rd-bar\{box-sizing:border-box;width:100%;max-width:none;height:var\(--nm-input-h\);[^}]*border-radius:var\(--nm-input-r\)!important/);
  assert.match(css, /#rdDock \.rd-tabs\{box-sizing:border-box;width:100%;max-width:none!important;height:var\(--nm-nav-h\);margin:var\(--nm-s\) 0 0!important;[^}]*border-radius:var\(--nm-nav-r\)!important/);
  assert.match(css, /#rdDock \.rd-tabs\{[^}]*background:var\(--nm-glass\)!important;[^}]*backdrop-filter:var\(--nm-blur\)!important/, 'frosted, never an opaque strip');
  assert.match(css, /\.cm-compose \.cm-inrow\{[^}]*min-height:var\(--nm-input-h\)!important;[^}]*border-radius:var\(--nm-input-r\)!important/, 'the chat composer is the same bar');
});
test('photo post and text post are one card; the text post has picture, name, chip in the sign colour, sign line and heart', () => {
  assert.match(css, /#cmList \.cm-bub\.cm-pbub\{border-radius:var\(--nm-card-r\)!important;width:100%!important/);
  assert.match(css, /\.cm-msg\.cm-tpost\{[^}]*padding:var\(--nm-m\)!important;\s*border-radius:var\(--nm-card-r\)!important/);
  assert.match(css, /\.cm-t\{[^}]*min-height:var\(--nm-chip-h\)!important;[^}]*border-radius:var\(--nm-chip-r\)!important;[\s\S]{0,260}color-mix\(in srgb,var\(--sp-sign,var\(--nm-accent\)\) 24%,var\(--nm-primary\)\)/);
  /* changed 20 Dec 2026 (the owner: "since their birthday is already in their profile, we remove it from the chat"): no sign line on any card */
  assert.match(chat, /const who2='',meta=mealPost\?'':'<div class="cm-meta">'\+who2\+'<\/div>'/);
  assert.match(chat, /const who='',prof=/, 'no picture in the chat (13 Dec 2026, Emmanuel: just the names)');
  assert.match(chat, /\+head\+meta\+quote\+msgBody\(m\)\+foot\+/, 'name, details under it, then the message, as on the photo post');
  assert.match(css, /#cmPaneChat \.cp-msg>\.cp-av,html\.rd-p1:not\(\[data-tb-keep\]\) #cmPaneChat \.cm-likers\{display:none!important\}/);
});
test('widget room and Studio: cards radius 20, chips 32 / 16, actions 44 / 22; both run under the frosted navigation', () => {
  assert.match(css, /#rdWard3 \.w3\{border-radius:var\(--nm-card-r\)!important;padding:var\(--nm-m\)!important/);
  assert.match(css, /#rdWard3 \.w3-b\{box-sizing:border-box;min-height:var\(--nm-chip-h\)!important;height:var\(--nm-chip-h\);[^}]*border-radius:var\(--nm-chip-r\)!important/);
  assert.match(css, /\.rd-wardon #rdWard3\{padding-bottom:0!important\}/);
  assert.match(css, /#rdStudio\.rdsf-full iframe\{height:100%!important\}/);
  assert.match(sf, /wrap\.classList\.toggle\('rdsf-full', menu\);/);
  /* changed 13 Dec 2026, fourth pass (Emmanuel: the Studio's top bar like the Community; the widgets are gone): the cards are the
     Download tab's cards, radius 20, padding 16 */
  /* 29 Dec 2026, night (the bento box, tests/bento-20261229.test.cjs): the Download cards are compartments of the box. Before: .st-dc with padding 16, radius 20 and its own glass. */ assert.match(hub, /\.bx-t\.st-dcb,[^{]*\{[^}]*padding:12px/);
  assert.match(hub, /html\.st-hub \.st-chip\{box-sizing:border-box;min-height:32px;height:32px;padding:0 12px;border-radius:16px;/);
  assert.match(hub, /html\.st-hub \.st-wb\{box-sizing:border-box;min-height:44px;border-radius:22px;/);
  assert.match(hub, /padding-bottom:calc\(var\(--nav-b,72px\) \+ 16px\)!important/);
});
