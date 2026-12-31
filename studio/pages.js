/* studio/pages.js (10 Dec 2026, owner message 13: one Studio screen, no pop-ups). Every surface behind the main screen is a full page:
   black, the Studio's gold, the title at the top and the one round Back (#back, 46 px, top left) that goes exactly one step back.
   The phone's Back and Escape do the same. One stack for all of them:
   - pages made here: push(id, {title, html, render(body, el), onClose, cls}) -> the page element; S.dlg(html) is a page too;
   - pages other files open themselves (the video page #view, the copy fallback #fb, the member gate #mlock, the members page
     .ml-admin, AI use, the food video, Video words, the Knowledge pages, the camera page #ccamPage, the Spoken camera): watched,
     one history step each, closed by their own close function.
   Each open page adds one history step (URL unchanged); closing a page any other way takes its step back quietly.
   On the main screen #back leaves the Studio as before (studio/index.html, home-back.js). */
(function (W, D) {
  'use strict';
  if (W.StudioPages && W.StudioPages.push) return;
  var OWN = [], SEQ = 0, pushed = 0, skip = 0, late = 0;
  /* changed 10 Dec 2026 (review): spoken.js never puts "on" on the Talking camera; #spRec exists only while it is open, and so does its
     For You feed (.sp-feed). Watched, the phone's Back closes them one step at a time instead of leaving the Studio. */
  var FOREIGN = '#view.on, #fb.on, #mlock:not([hidden]), .ml-admin, #aiuse.on, #amFood.on, #vwords.on, #kxpage:not([hidden]), #ccamPage, #spRec, .sp-feed, #stTour';
  /* 30 Dec 2026: #stTour is the guided tour's one Back step (studio/tour.js). It is no page: nothing is covered, no round Back for it */
  function tour() { return D.getElementById('stTour') ? 1 : 0; }
  var L = (function () { var l = ''; try { l = localStorage.getItem('lowispike.lang') || ''; } catch (e) { } l = String(l || navigator.language || 'en').slice(0, 2).toLowerCase(); return l === 'de' || l === 'es' ? l : 'en'; })();
  var BACK = {en: 'Back', de: 'Zurück', es: 'Atrás'}[L];
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return {'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]; }); }
  /* every open surface, the newest last */
  function open() {
    var l = OWN.map(function (p) { return p.el; });
    D.querySelectorAll(FOREIGN).forEach(function (el) { if (!el.__stAt) el.__stAt = ++SEQ; if (l.indexOf(el) < 0) l.push(el); });
    return l.filter(function (el) { return el.isConnected; }).sort(function (a, b) { return (a.__stAt || 0) - (b.__stAt || 0); });
  }
  function count() { return open().length; }
  /* the newest page is on top: a surface that closed forgets its place, so the video page opened from the Swipe file page lies above it */
  var SEEN = [];
  function stack() {
    var cur = Array.prototype.slice.call(D.querySelectorAll(FOREIGN));
    SEEN.forEach(function (el) { if (cur.indexOf(el) < 0 && !OWN.some(function (p) { return p.el === el; })) { delete el.__stAt; el.style.zIndex = ''; } });
    SEEN = cur;
    open().forEach(function (el, i) { if (el.id === 'ccamPage' || el.id === 'spRec' || el.classList.contains('sp-feed')) return; el.style.zIndex = String(41 + i); });
  }
  function sync() {
    var n = count();
    D.documentElement.classList.toggle('st-paged', n > tour());
    /* 29 Dec 2026: a step back that is still under way comes first. A page opened in the same breath as another one closed used to
       lose its step, and the next Back left the Studio. The step is added when the phone has arrived (popstate), at the latest after 1.5 s. */
    if (pushed < n && skip > 0) return;
    while (pushed < n) { try { history.pushState({studioPg: pushed + 1}, '', location.href); } catch (e) { break; } pushed++; }
    if (pushed > n) { var k = pushed - n; pushed = n; skip++; clearTimeout(late); late = setTimeout(function () { if (skip) { skip = 0; sync(); } }, 1500); try { history.go(-k); } catch (e) { skip--; } }
  }
  /* close one surface the way its own file closes it */
  function shut(el) {
    if (!el) return;
    var own = OWN.filter(function (p) { return p.el === el; })[0];
    if (own) { OWN.splice(OWN.indexOf(own), 1); el.remove(); if (own.onClose) try { own.onClose(); } catch (e) { } return; }
    if (el.id === 'view') { if (W.STUDIO && W.STUDIO.closeView) W.STUDIO.closeView(true); else el.classList.remove('on'); return; }
    if (el.id === 'fb') { el.classList.remove('on'); return; }
    if (el.id === 'mlock') { el.hidden = true; return; }
    if (el.id === 'stTour') { if (W.StudioTour) W.StudioTour.close(); if (el.isConnected) el.remove(); return; }
    if (el.id === 'ccamPage') { if (W.LowiCompanionCam && W.LowiCompanionCam.close) W.LowiCompanionCam.close(); else el.remove(); return; }
    if (el.id === 'aiuse' && W.StudioAiUse) { W.StudioAiUse.close(); return; }
    if (el.id === 'vwords' && W.StudioWords) { W.StudioWords.close(); return; }
    if (el.id === 'kxpage' && W.StudioKnowledge && W.StudioKnowledge.back) { W.StudioKnowledge.back(); return; }
    if (el.id === 'spRec') { var rc = el.querySelector('[data-sp="rclose"]'); if (rc) rc.click(); else el.remove(); return; }
    if (el.classList.contains('sp-feed')) { var fx = el.querySelector('.sf-x'); if (fx) fx.click(); else el.remove(); return; }
    var x = el.querySelector('[data-pg-close], .vtop [data-a="close"], .vtop .ib, .pg-back, [data-x]');
    if (x) { x.click(); if (!el.isConnected || !(el.classList.contains('on') || el.id === 'ccamPage') || el.hidden) return; }
    if (el.classList.contains('ml-admin')) { el.remove(); return; }
    el.classList.remove('on'); if (el.id === 'kxpage') el.hidden = true;
    D.body.style.overflow = '';
  }
  function back() { var l = open(), el = l[l.length - 1]; if (!el) return false; shut(el); setTimeout(sync, 0); return true; }
  /* push(id, o): a new full page on top; the same id again replaces that page in place */
  var BARE = /^(crplace|crchat|folder|aivids)$/;
  function push(id, o) {
    o = o || {};
    var p = OWN.filter(function (q) { return q.id === id; })[0];
    if (p && o.replace !== false) { OWN.splice(OWN.indexOf(p), 1); OWN.push(p); }
    else {
      var el = D.createElement('section'); el.className = 'st-page ld-in' + (o.cls ? ' ' + o.cls : ''); el.id = 'pg-' + id; el.setAttribute('data-ld-door', 'studio');
      el.setAttribute('role', 'region'); el.__stAt = ++SEQ;
      p = {id: id, el: el, onClose: o.onClose}; OWN.push(p); D.body.appendChild(el);
    }
    p.onClose = o.onClose || p.onClose; p.el.__stAt = ++SEQ;
    var title = o.title || '';
    p.el.setAttribute('aria-label', title || BACK);
    p.el.innerHTML = '<header class="st-pg-h"><span class="st-pg-sp" aria-hidden="true"></span><h1 class="ld-head-title st-pg-t">' + esc(title) + '</h1><span class="st-pg-sp">' + (o.end || '') + '</span></header><div class="st-pg-b">' + (o.html || '') + '</div>';
    var body = p.el.querySelector('.st-pg-b');
    /* 30 Dec 2026 (the bento box, box-pages.css): a page is a tray, unless it draws its own box or fills the screen (the chat).
       Later the same day "Make a video" and its pages are trays too (Emmanuel: "make sure you apply this bento box style also inside here") */
    if (body.classList && !o.tray && !BARE.test(id) && !/class="bx[ "]/.test(o.html || '')) body.classList.add('bx-pgb');
    if (o.render) o.render(body, p.el);
    p.el.scrollTop = 0;
    sync(); paintBack(); stack();
    return p.el;
  }
  function close(id) { var p = OWN.filter(function (q) { return q.id === id; })[0]; if (p) { shut(p.el); sync(); paintBack(); } }
  function get(id) { var p = OWN.filter(function (q) { return q.id === id; })[0]; return p ? p.el : null; }
  function top() { var l = open(); return l[l.length - 1] || null; }
  /* the one Back: a page open -> one step back; none -> the Studio's own way out (index.html, home-back.js) */
  function paintBack() {
    var b = D.getElementById('back'); if (!b) return;
    var t = top(); if (t && t.id === 'stTour') t = null; var cam = t && (t.id === 'ccamPage' || t.id === 'spRec');
    b.classList.toggle('is-page', !!t); b.classList.toggle('is-cam', !!cam);
  }
  function wire() {
    var b = D.getElementById('back');
    if (b && !b.__pg) { b.__pg = 1; b.addEventListener('click', function (e) { if (!count()) return; e.preventDefault(); e.stopImmediatePropagation(); back(); }, true); }
  }
  /* S.dlg(html) (older files): a page with the first <h2> as its title */
  function dlg(html) {
    var m = String(html || '').match(/^\s*<h2[^>]*>([\s\S]*?)<\/h2>/), title = m ? m[1].replace(/<[^>]+>/g, '') : '';
    var body = m ? String(html).slice(m[0].length) : String(html || '');
    return push('dlg', {title: title.replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'"), html: '<div class="st-dlg-in">' + body + '</div>', cls: 'st-dlg'});
  }
  function dlgClose() { close('dlg'); }
  try { new MutationObserver(function () { sync(); paintBack(); stack(); }).observe(D.body || D.documentElement, {childList: true, subtree: true, attributes: true, attributeFilter: ['class', 'hidden']}); } catch (e) { }
  W.addEventListener('popstate', function (e) {
    if (skip > 0) { skip--; e.stopImmediatePropagation(); if (!skip) sync(); return; }
    if (pushed > 0) { e.stopImmediatePropagation(); pushed--; var l = open(), el = l[l.length - 1]; if (el) shut(el); D.documentElement.classList.toggle('st-paged', count() > tour()); paintBack(); }
  });
  D.addEventListener('keydown', function (e) { if (e.key !== 'Escape' || !count()) return; var t = top(); if (t && (t.id === 'ccamPage' || t.id === 'spRec')) return; e.preventDefault(); e.stopImmediatePropagation(); back(); }, true);
  if (D.readyState === 'loading') D.addEventListener('DOMContentLoaded', wire); else wire();
  W.StudioPages = {push: push, close: close, back: back, get: get, top: top, count: count, open: count, dlg: dlg, dlgClose: dlgClose, wire: wire, sync: sync};
})(window, document);
