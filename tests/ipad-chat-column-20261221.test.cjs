/* 21 Dec 2026, the owner: "iPad UI looks so bad in every room. Too big or not fitting." On wide screens the Chat room, its text bar
   and the top tabs share one centred column; phones stay as they are. */
const test = require('node:test'), assert = require('node:assert'), fs = require('node:fs'), path = require('node:path');
const css = fs.readFileSync(path.join(__dirname, '..', 'redesign-p1.css'), 'utf8');
const i = css.indexOf('21 Dec 2026, the owner: "iPad UI looks so bad in every room'), block = css.slice(i);

test('the wide-screen column rule exists and only applies from 700 px', () => {
  assert.ok(i > 0);
  assert.match(block, /@media \(min-width:700px\)\{/);
  assert.ok(block.indexOf('@media (min-width:700px){') < block.indexOf('#cmList'), 'the rules sit inside the media query');
});

test('the conversation, its text bar and the top tabs are centred in at most 760 px', () => {
  assert.match(block, />\.rm-bar\{margin-left:auto!important;margin-right:auto!important\}/);
  assert.match(block, /#cmList,/);
  assert.match(block, />\.cm-compose,/);
  assert.match(block, /max-width:760px!important;margin-left:auto!important;margin-right:auto!important;width:100%!important/);
});

test('the text bar rule outranks the phone rule that makes it full width', () => {
  assert.match(block, /html\.rd-p1:not\(\[data-tb-keep\]\):not\(#x\):not\(#y\) body [^{,]*>\.cm-compose,/);
});
