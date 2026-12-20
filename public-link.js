/* public-link.js (4 Dec 2026, Emmanuel: "every time I share something within my app it still says the real ETM GitHub ...
   instead of my actual domain"). The app is served at https://lowispike.com/ (same files, same server as
   https://therealetm.github.io/lowispike/). People who installed the app from the old address still open it there, and every
   share link was built from the address the page is open at. We do NOT move anyone to the new address (their sign-in and data on
   this phone live on the old one); we only make every link that LEAVES the app (Share sheet, Copy) use lowispike.com.
   The path, ?query (share keys like ?s=...) and #hash stay exactly the same, so the server checks are unchanged. */
(function () {
  'use strict';
  var W = window, N = W.navigator;
  var OLD = /https?:\/\/therealetm\.github\.io\/lowispike(\/|(?=[?#\s"'<)]|$))/gi, NEW = 'https://lowispike.com/';
  function pub(s) { return typeof s === 'string' ? s.replace(OLD, NEW) : s; }
  W.LowiPublicLink = pub;
  /* 20 Dec 2026 (the creator page, profile-page.js): a person's own page is always shown and shared as https://lowispike.com/@handle
     (Emmanuel: "make sure also the link is our domain link, you keep using the GitHub link"). 404.html sends /@handle to u/?handle. */
  pub.profile = function (h) { h = String(h == null ? '' : h).trim().replace(/^@/, '').toLowerCase(); return /^[a-z0-9][a-z0-9._]{2,23}$/.test(h) ? NEW + '@' + h : NEW; };
  pub.HOME = NEW;
  try {
    if (N.share && !N.share.__pub) {
      var share = N.share.bind(N);
      var s2 = function (d) {
        if (d && typeof d === 'object') { var o = {}; for (var k in d) o[k] = (k === 'url' || k === 'text' || k === 'title') ? pub(d[k]) : d[k]; d = o; }
        return share(d);
      };
      s2.__pub = 1; N.share = s2;
    }
  } catch (e) { }
  try {
    var C = N.clipboard;
    if (C && C.writeText && !C.writeText.__pub) {
      var wt = C.writeText.bind(C);
      var w2 = function (t) { return wt(pub(t)); };
      w2.__pub = 1; C.writeText = w2;
    }
  } catch (e) { }
  /* old-style copy (a hidden field + execCommand('copy')): fix the copied text too */
  try {
    W.document.addEventListener('copy', function (e) {
      try {
        var a = W.document.activeElement, t = '';
        if (a && (a.tagName === 'TEXTAREA' || a.tagName === 'INPUT') && typeof a.selectionStart === 'number') t = a.value.slice(a.selectionStart, a.selectionEnd);
        else t = String(W.getSelection ? W.getSelection() : '');
        if (!t || !OLD.test(t)) { OLD.lastIndex = 0; return; }
        OLD.lastIndex = 0;
        e.clipboardData.setData('text/plain', pub(t)); e.preventDefault();
      } catch (x) { }
    }, true);
  } catch (e) { }
})();
