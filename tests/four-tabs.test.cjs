'use strict';
/* 13 Dec 2026 (Emmanuel: four things in the bar, like ChatGPT; the chat room is Community again) */
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const R = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const js = R('redesign-p1.js'), css = R('redesign-p1.css'), p2 = R('redesign-p2.js');
/* changed 20 Dec 2026 (chat-first, owner: "the companion interface into page 2 and the community chat into page 1"): Community is first,
   the companion second (was: Misty, Community) */
test('the bar has four tabs in order: Community, the companion, creator room, widget room', () => {
  const m = js.match(/<div class="rd-tabs" role="tablist">(.*?)<\/div>/)[1];
  assert.deepStrictEqual([...m.matchAll(/data-rd="(\w+)"/g)].map(x => x[1]), ['foryou', 'home', 'widgets', 'studio']);   /* changed 20 Dec 2026 (lead): Studio moves to the last place */
  assert.match(js, /k === 'widgets'\) \{ (?:stud\(false\); )?ward\(!H\.classList\.contains\('rd-wardon'\)\); sync\(\); \}/);
  assert.match(js, /k === 'studio'\)[^\n]*location\.href = 'studio\/'/, 'studio\/ as a page stays the fallback (13 Dec 2026: it opens inside the app first, studio-frame.js)');
  assert.match(js, /const sel = (?:H\.classList\.contains\('rd-studon'\) \? 'studio' : )?H\.classList\.contains\('rd-wardon'\) \? 'widgets' : t;/, 'the fourth tab is selected while the widget room is open');
  assert.match(js, /b\.setAttribute\('aria-label', b\.textContent\)/, 'icon tabs keep a spoken name');
});
test('the row stays on Community and in the widget room; the pill only where it belongs', () => {
  assert.match(css, /html\.rd-p1(?::not\(\[data-tb-keep\]\))?\.rd-com #rdDock\{display:block\}/);
  assert.match(css, /html\.rd-p1(?::not\(\[data-tb-keep\]\))?\.rd-com:not\(\.cfd-on\) #rdDock \.rd-bar\{display:none!important\}/);
  assert.match(css, /html\.rd-p1(?::not\(\[data-tb-keep\]\))?\.rd-wardon #rdDock\{display:block!important;z-index:60\}/);
  assert.match(css, /html\.rd-p1(?::not\(\[data-tb-keep\]\))?\.rd-wardon #rdDock \.rd-bar\{display:none!important\}/);
  assert.match(css, /--rd-glass:[^;]+;--rd-glass-line:[^;]+;--rd-glow:/, 'glass tokens, not hard-coded values');
});
test('the chat room is the default Community; the one feed is opt-in; the widget room survives a tab change', () => {
  assert.match(p2, /FL\[p\] = p === 'p5' \? ls\.get\(k\) === '1' : ls\.get\(k\) !== '0';/);
  assert.ok(!/if \(!onHome\(\)\) \{[^\n]*wardShow\(false\)/.test(p2));
});
/* 13 Dec 2026 (Emmanuel: "this isn't as slick as ChatGPT", "look at how the chat room looks"): no black strip, one floating glass
   capsule on every tab, the chat room without its frame or a Back, and the glass keeps its teal under Dark (true black) */
test('the tab row is a floating glass capsule, never a black strip', () => {
  const css = fs.readFileSync(path.join(__dirname, '..', 'redesign-p1.css'), 'utf8');
  const blk = css.slice(css.indexOf('===== four tabs'), css.indexOf('===== end four tabs'));
  assert.doesNotMatch(blk, /rgba\(6,14,28,\.72\)/);
  assert.match(blk, /#rdDock \.rd-tabs\{max-width:330px;[^}]*border-radius:30px;[^}]*backdrop-filter/);
  assert.ok(require('../true-black-core.js').skipSelector('html.rd-p1:not([data-tb-keep]) #rdDock .rd-tabs'));
  assert.match(blk, /:root:not\(\[data-tb-keep\]\)\{--rd-glass:/);
  assert.match(blk, /#cpRoom#cpRoom#cpRoom\{border-color:transparent!important/);
});
test('the Community tab gets no round Back for its room or its X', () => {
  const js = fs.readFileSync(path.join(__dirname, '..', 'bottom-close.js'), 'utf8');
  assert.match(js, /H\.classList\.contains\('rd-com'\) && \(top\.id === 'cgClose' \|\| top\.id === 'secX'\)/);
});
