/* 13 Dec 2026 (Emmanuel): "B-roll: pick several B-rolls as before" and "If I set the thumbnail once, it should be set for everything
   ... Only if I switch the thumbnail by choosing a different thumbnail." PHOTO and B-ROLL take several at once from the phone; they
   wait in a tray of small pictures above the seconds strip, kept on the phone; the one in use is framed in gold and stays chosen
   until another one is tapped. */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const read = (f) => fs.readFileSync(path.join(__dirname, '..', 'studio', f), 'utf8');
const CAM = read('cam.js'), CSS = read('cam.css'), HTML = read('index.html');

test('the gallery takes several pictures or clips at once (one take for TALK)', () => {
  assert.match(CAM, /FILE\.multiple = ST\.mode !== 'talk';/);
  assert.match(CAM, /if \(ST\.mode === 'photo'\) \{ fs = fs\.filter\(function \(f\) \{ return \/\^image\\\/\/\.test\(f\.type\); \}\); if \(fs\.length\) trayAdd\('photo', fs\); return; \}/);
  assert.match(CAM, /trayAdd\('broll', fs\);/);
});

test('the trays are kept on the phone, with the one in use, and come back at the next open', () => {
  assert.match(CAM, /var TRAY = \{photo: \[\], broll: \[\]\}, TRAY_MAX = \{photo: 12, broll: 8\}, KEEP_MAX = 500e6;/);
  assert.match(CAM, /Promise\.all\(\[keptGet\('tray\.photo'\), keptGet\('tray\.broll'\), keptGet\('sel\.photo'\), keptGet\('sel\.broll'\), keptGet\('still'\)\]\)/);
  assert.match(CAM, /keptPut\('sel\.' \+ m, id\);/, 'the one in use is remembered');
  assert.match(CAM, /\n    trayLoad\(\);\n/, 'loaded when the camera opens');
  assert.match(CAM, /if \(m === 'broll' && !RT\.clip && RT\.clipSel\)/, 'entering B-ROLL brings the chosen clip back');
});

test('a tray shows small pictures, + to add more, the one in use framed with an x to take it out; tapped again it goes back to the camera', () => {
  assert.match(CAM, /<div class="cm-tray" id="cmTray" hidden role="group"><\/div>/);
  assert.match(CAM, /data-cm="gallery" aria-label="' \+ esc\(t\('trayAdd'\)\) \+ '">\+<\/button>/);
  assert.match(CAM, /data-cm="tray" data-i="' \+ x\.id \+ '" aria-pressed="' \+ sel \+ '"/);
  assert.match(CAM, /data-cm="trayx" data-i="' \+ x\.id \+ '" aria-label="' \+ esc\(t\('trayX'\)\) \+ '">×<\/button>/);
  assert.match(CAM, /if \(!quiet && m === 'photo' && RT\.stillId === id && !RT\.stillOff\) \{ RT\.stillOff = true;/);
  assert.match(CAM, /if \(!quiet && m === 'broll' && RT\.clip && RT\.clipId === id\) \{ dropClip\(true\);/);
  assert.match(CAM, /function thumbOf\(m, blob\)/, 'a small picture made once, not the full photo twelve times');
  for (const k of ['trayP', 'trayB', 'trayN', 'trayX', 'trayAdd']) assert.match(CAM, new RegExp(k + ": \\['[^']+', '[^']+', '[^']+'\\]"), k + ' in three languages');
});

test('the tray has real touch targets, sits clear of the right rail and hides while filming or looking at a result', () => {
  assert.match(CSS, /\.cm-tray\{position:absolute;left:14px;right:calc\(env\(safe-area-inset-right,0px\) \+ 80px\)/);
  assert.match(CSS, /\.cm-ti\{flex:none;display:block;width:44px;height:56px/);
  assert.match(CSS, /\.cm-tdel::before\{content:"";position:absolute;inset:-10px -10px 0 0\}/, "the small x has a larger touch area, out and up, never over the picture's middle");
  assert.match(CSS, /\.cm\.is-edit \.cm-tray,\.cm\.is-after \.cm-tray,\.cm\.is-review \.cm-tray,\.cm\.is-rec \.cm-tray\{display:none\}/);
  assert.match(CAM, /paintTray\(m, !!\(after \|\| rev \|\| ed \|\| live\)\)/);
});

test('the camera files are asked for again after the change', () => {
  assert.match(HTML, /cam\.js\?v=\d+/);   /* 14 Dec 2026: the exact numbers live in the newest camera test */
  assert.match(HTML, /cam\.css\?v=\d+/);
});
