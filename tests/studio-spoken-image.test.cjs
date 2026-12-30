const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const source = fs.readFileSync(process.env.SPOKEN_SOURCE || path.join(__dirname, '../studio/spoken.js'), 'utf8');
const studioHtml = fs.readFileSync(path.join(__dirname, '../studio/index.html'), 'utf8');

test('each Spoken preview offers a clearly named, localized Save image action', () => {
  assert.match(source, /saveImage: \['Save image', 'Bild speichern', 'Guardar imagen'\]/);
  assert.match(source, /imageShared: \['Image shared', 'Bild geteilt', 'Imagen compartida'\]/);
  assert.match(source, /imageDownloaded: \['Image downloaded', 'Bild heruntergeladen', 'Imagen descargada'\]/);
  assert.match(source, /imageFail: \['Could not save this image\. Try again\.', 'Dieses Bild konnte nicht gespeichert werden\. Versuch es noch einmal\.', 'No se pudo guardar la imagen\. Inténtalo otra vez\.'\]/);
  /* changed 10 Dec 2026 (owner message 13: one Studio screen, see DECISIONS.md "10 Dec 2026: the Studio is one screen"): the Talking texts are
     cards on the one screen (no per-card picture); Save image stays on each preview of the ▶ feed of your takes */
  assert.match(source, /data-sf="saveimg" data-i="' \+ i \+ '" aria-label="' \+ esc\(t\('saveImage'\)\)/);
  assert.match(source, /\(imageSrc \? '' : ' disabled'\)/);
  assert.match(source, /if \(k === 'saveimg'\) return saveImageFor\(vis\(\)\[i\]\);/);
  /* changed 10 Dec 2026 (the chat is the interface): v=21, so phones load the Spoken screen that takes its place under the chat;
     v=22 the same day (one text remote: the same steps everywhere, left and right in the camera too) */
  /* changed 9 Dec 2026 (her in the Spoken camera: her face in the rail, companion-cam.js): v=24 */
  /* changed 9 Dec 2026 (one text writer): v=25 */
  /* changed 10 Dec 2026 (owner message 13: one Studio screen ...): v=26 */
  /* updated 14 Dec 2026 (camera: the raw YouTube band, R.crop): spoken v29; updated 14 Dec 2026 again (LS-CAM-LONG: read and written in pieces): v30 */ /* 16 Dec 2026 (space-delete: StudioSpoken.drop): v31 */ /* 27 Dec 2026 (Make a video (AI): StudioSpoken._text for captions): v32 */ assert.match(studioHtml, /<script src="spoken\.js\?v=33"><\/script>/);
});

test('image export matches the preview at portrait resolution and keeps its overlay', () => {
  assert.match(source, /function thumbnailImage\(src, text, pos\)/);
  assert.match(source, /c\.width = 1080; c\.height = 1920/);
  assert.match(source, /drawText\(ctx, text, 1080, 1920, pos\)/);
  assert.match(source, /toBlob\(function \(blob\).*'image\/png'/);
  assert.match(source, /new File\(\[blob\], 'lowispike-spoken-image-/);
  assert.match(source, /navigator\.share\(\{files: \[file\]\}\)/);
  assert.match(source, /var tk = takeOf\(x\.id\), src = THUMB \|\| \(tk && tk\.thumb\) \|\| ''/);
  assert.doesNotMatch(source, /var tk = takeOf\(x\.id\), src = tk && tk\.thumb \? tk\.thumb : THUMB/);
});

test('image feedback is separate; existing Spoken video save remains on its current path', () => {
  assert.match(source, /if \(k === 'saveimg'\) return saveImage\(\+b\.dataset\.i\);/);
  assert.match(source, /S\.toast\(t\('imageShared'\)\)/);
  assert.match(source, /S\.toast\(t\('imageFail'\)\)/);
  assert.match(source, /if \(k === 'savev'\) return saveTakes\(\[REC\.take\]\);/);
});

test('Spoken For You puts Save image directly above the Record (mic) button', () => {
  const feedStart = source.indexOf('function feedOpen(start)');
  const feedEnd = source.indexOf('/* ---------- the recorder ---------- */', feedStart);
  const feed = source.slice(feedStart, feedEnd);
  const feedPaint = feed.slice(feed.indexOf('function feedPaint(keepScroll)'), feed.indexOf('/* only the slide in view plays'));
  const recAt = feedPaint.indexOf('data-sf="rec"');
  const likeAt = feedPaint.indexOf('data-sf="like"');
  const saveAt = feedPaint.indexOf('data-sf="saveimg"');

  assert.ok(recAt >= 0 && saveAt >= 0 && saveAt < recAt, 'Save image is rendered directly above Record');
  assert.ok(likeAt === -1 || likeAt > recAt, 'Like stays below Record');
});

test('Spoken For You puts Save image beside Like and exports the slide currently shown', () => {
  const feedStart = source.indexOf('function feedOpen(start)');
  const feedEnd = source.indexOf('/* ---------- the recorder ---------- */', feedStart);
  const feed = source.slice(feedStart, feedEnd);
  const feedPaint = feed.slice(feed.indexOf('function feedPaint(keepScroll)'), feed.indexOf('/* only the slide in view plays'));
  const likeAt = feedPaint.indexOf('data-sf="like"');
  const saveAt = feedPaint.indexOf('data-sf="saveimg"');

  assert.ok(likeAt === -1 || (saveAt > likeAt && saveAt < feedPaint.indexOf('data-sf="renew"')) || (likeAt >= 0 && saveAt < likeAt), 'Save image sits next to Like');
  assert.match(feedPaint, /aria-label="' \+ esc\(t\('saveImage'\)\)/, 'the action is named in the current language');
  assert.match(feedPaint, /imageSrc \? '' : ' disabled'/, 'the action is unavailable without a thumbnail');
  assert.match(feed, /if \(k === 'saveimg'\) return saveImageFor\(vis\(\)\[i\]\);/, 'it saves the image for the visible slide');
  assert.match(source, /function saveImageFor\(x\)/, 'it uses the existing thumbnail-with-text export flow');
});
