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
  assert.match(CAM, /if \(k === 'hide'\) \{ ST\.ttx = ST\.ttx === false; keep\(\); return paint\(\); \}/, 'it stays as it was left');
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
