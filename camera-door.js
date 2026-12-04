/* camera-door.js (4 Dec 2026, Emmanuel: "every bubble ... its own app"): the Insulin Spike Camera door (?door=camera, short link camera/).
   The app opened as this door shows the existing six-tile food check (Live scan, Food photo, Gallery, Barcode, Food name, Deep analyze)
   straight away, as the whole app. Nothing new is drawn: it only opens the same chooser Home's Scan opens (LowiLiving.scan / LowiDex.scan),
   and opens it again a moment after nothing is on screen any more (a result closed, the chooser closed). While the chooser, a camera,
   a result or any sheet is open it waits, so the camera, the microphone, the photo picker and the results work exactly as before.
   Same account, same data, same server checks as the world. */
(function () {
  'use strict';
  var W = typeof window !== 'undefined' ? window : {}, D = W.document;
  function busy(doc) {
    doc = doc || D; if (!doc) return true;
    var sw = doc.getElementById('sheetwrap');
    if (doc.getElementById('b3Cam') || doc.querySelector('body > .r2-ov') || (sw && sw.classList.contains('open'))) return true;
    try { if (W.LowiSpirit && W.LowiSpirit.isOpen && W.LowiSpirit.isOpen()) return true; } catch (e) { }
    return false;
  }
  if (typeof module !== 'undefined' && module.exports) module.exports = { busy: busy };
  var door = W.LowiDoor;
  if (!D || !door || door.id !== 'camera') return;
  function signedIn() { try { return !!(W.LowiAuth && W.LowiAuth.signedIn && W.LowiAuth.signedIn()); } catch (e) { return false; } }
  function open() {
    try { if (W.LowiLiving && W.LowiLiving.scan) W.LowiLiving.scan('cam'); else if (W.LowiDex && W.LowiDex.scan) W.LowiDex.scan('cam'); } catch (e) { }
  }
  var idle = 0;
  function tick() {
    if (!signedIn() || D.visibilityState !== 'visible' || busy()) { idle = 0; return; }
    if (++idle >= 2) { idle = 0; open(); }
  }
  function start() { if (signedIn() && !D.getElementById('b3Cam')) open(); setInterval(tick, 1200); }
  if (D.readyState === 'complete') setTimeout(start, 700); else W.addEventListener('load', function () { setTimeout(start, 700); });
})();
