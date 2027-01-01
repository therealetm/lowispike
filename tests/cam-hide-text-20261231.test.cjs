/* 31 Dec 2026 (Emmanuel, a screenshot of the camera): "Add a button so I can remove the text on screen, so that when I save the video, it
   saves quickly, you know? Both the YouTube and the TikTok video". */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const read = (f) => fs.readFileSync(path.join(__dirname, '..', 'studio', f), 'utf8');
const CAM = read('cam.js'), CSS = read('cam.css'), SP = read('spoken.js');

test('Hide text: a button in the rail, off the screen and off what is saved, and the way back', () => {
  assert.match(CAM, /rb\('hide', 'noTx', 'hideT', 'hideTA'\)/);
  assert.match(CAM, /if \(k === 'hide'\) \{ ST\.ttx = ST\.ttx === false; keep\(\); if \(!ST\.ttx\) hint\(t\('hidden'\), 3600\); return paint\(\); \}/, 'it stays as it was left');
  assert.match(CAM, /function drawOver916\(text\) \{ if \(ST\.ttx === false\) return function \(\) \{ \};/, 'a photo and a B-roll are saved without it too');
  assert.match(CAM, /txt: ST\.ttx !== false/, 'a take starts as the camera stood');
  for (const f of ['editOn', 'useText']) assert.match(CAM, new RegExp('function ' + f + '\\([^)]*\\) \\{ showText\\(\\);'), f + ' brings it back');
  assert.match(CSS, /\.cm\.is-textoff \.cm-rb-new,\.cm\.is-textoff \.cm-rb-pack,\.cm\.is-textoff \.cm-rb-edit\{display:none\}/);
  for (const k of ['hideT', 'hideTA', 'showT', 'showTA', 'both', 'bothOk']) assert.match(CAM, new RegExp(k + ": \\['[^']+', '[^']+', '[^']+'\\]"), k);
});

test('a Dual take: both videos from one reading, one Save for both', () => {
  assert.match(CAM, /if \(RT\.take && RT\.take\.dual && !post\) return takeBoth\(\);/);
  assert.match(CAM, /share\(ids\.map\(function \(id\) \{ return readyOut\(tk, id\)\.file; \}\), false\)/, 'both files in one sheet');
  assert.match(CAM, /if \(!job\.dead && RT\.take === tk && b && b\.size\) tk\.outs\[oid\] = \{file: fileOf\(oid, b\), key: key2\}/, 'kept with the settings it was made with');
  assert.match(SP, /if \(two\) two\.frame\(fr, rot, R\.mir, t, ot, ot >= kf\)/);
  assert.match(SP, /two && two\.busy\(\)/, 'its queue is bounded as well');
});

test('the second video never stops the first one', () => {
  const i = SP.indexOf('  function twin('), src = SP.slice(i, SP.indexOf('  function bakeDec(', i));
  assert.match(src, /error: end/); assert.match(src, /catch \(e\) \{ end\(\); \}/); assert.match(src, /\.catch\(end\)/);
  assert.doesNotMatch(src, /rej\(|fail\(/);
});

/* 1 Jan 2027, night (Emmanuel, with the camera open: "where's the button to turn off the AI text ... put it there") */
test('an X on the text itself turns it off, and the YouTube window does not lie over the words', () => {
  assert.match(CAM, /class="cm-txx" data-cm="hide" id="cmTxX" hidden/); assert.match(CSS, /\.cm-txx\{[^}]*width:44px;height:44px/); assert.match(CAM, /hidden: \['[^']+', '[^']+', '[^']+'\]/);
  const src = /function offText[\s\S]*?\n  \}/.exec(CAM)[0], mk = (top, bottom, st, drag) => new Function('WDRAG', 'RT', 'ST', 'TXT', src + ';return offText')(!!drag, {}, { text: 'x', ttx: true, ...st }, { getBoundingClientRect: () => ({ top, bottom, height: bottom - top }) });
  assert.equal(mk(214, 350)(104, 100, 103), null, 'free: it stays where it was put'); const a = mk(214, 350)(112, 109, 103); assert.ok(a.h <= 105 && a.top >= 103 && a.top + a.h <= 210, 'a little smaller, above the text'); assert.deepEqual(mk(90, 220)(60, 100, 52), {}, 'no room above: its first place');
  assert.equal(mk(214, 350, { ttx: false })(200, 109, 103), null); assert.equal(mk(214, 350, {}, true)(200, 109, 103), null, 'never under the finger');
});
