/* tiktok-open.js: TikTok posts in For You, Oct 25, 2026.
 * Emmanuel (voice): "every TikTok video inside my app, we see a thumbnail, the thumbnail or preview at least. And there is a play
 * button which opens TikTok ... It should open TikTok direct."
 * 1. Picture: TikTok's own picture links expire after a few days, so the server function tiktok-meta copies the cover into our
 *    storage and writes that stable link on the post (posts.meta.thumb, .vid). Posts that still lack it are filled in quietly,
 *    once per post per session, and the slide gets its picture in place. The picture is asked for at the size it is shown.
 * 2. Open: in the iOS Home Screen app a link opens in the in-app sheet, where universal links never reach the TikTok app (same
 *    problem as Deep Analyze, gpt-open.js). There the tap goes to TikTok's own scheme with the video id; when no app takes it
 *    within 2.5 s, the button says so and the next tap opens the TikTok page. Everywhere else the plain https link opens
 *    (Safari and Android hand it to the app themselves). Never an embed, never TikTok's player with its like/share sidebar.
 * 3. No white page (30 Dec 2026, Emmanuel: "clicking on a video on TikTok ... when coming back we're on this white page where you can
 *    barely see the back button"): that page is the in-app sheet, left empty when TikTok's site hands over to the TikTok app. So in the
 *    Home Screen app a TikTok link goes to the sheet only when there is no TikTok app. A link whose video number is not known is looked
 *    up first (tiktok-meta), plain links (<a href>) take the same way, in the Studio too, and once the app was seen to open,
 *    a slow opening (the phone asks "Open in TikTok?") is no longer taken for "no app".
 */
(function (root) {
  'use strict';
  var STORE = /^https:\/\/[a-z0-9]+\.supabase\.co\/storage\/v1\/object\/public\/media\/tiktok\/\d{8,25}\.(?:jpg|webp|png)$/;
  var HINT = {
    de: 'Keine TikTok-App? Nochmal tippen f\u00fcr den Browser',
    en: 'No TikTok app? Tap again to open it in the browser',
    es: '\u00bfSin la app de TikTok? Toca otra vez para el navegador'
  };
  function isTikTok(url) {
    try { var x = new URL(String(url || '')); return /^https?:$/.test(x.protocol) && /(^|\.)tiktok\.com$/i.test(x.hostname); } catch (e) { return false; }
  }
  /* the video id: what the server found (works for vm.tiktok.com short links too), else the one in the link itself */
  function vidOf(p) {
    var m = p && p.meta, v = m && m.vid != null ? String(m.vid) : '';
    if (/^\d{8,25}$/.test(v)) return v;
    var r = /\/(?:video|v|photo)\/(\d{8,25})/.exec(String((p && p.url) || '')) || (stable(m && m.thumb) && /\/tiktok\/(\d{8,25})\./.exec(m.thumb));   /* our picture is stored by the video's number */
    return r ? r[1] : '';
  }
  function stable(t) { return typeof t === 'string' && STORE.test(t); }
  /* our stored picture, cut to the size it is drawn at (cover, no stretching); anything else as it is */
  function sized(t, w, h) {
    if (!stable(t)) return t || '';
    return t.replace('/storage/v1/object/public/', '/storage/v1/render/image/public/') + '?width=' + (w | 0) + '&height=' + (h | 0) + '&resize=cover&quality=72';
  }
  function appURL(vid) { return /^\d{8,25}$/.test(String(vid || '')) ? 'snssdk1233://aweme/detail/' + vid : ''; }
  function needsHeal(p) { return !!(p && p.cloud && isTikTok(p.url) && !stable(p.meta && p.meta.thumb)); }

  if (typeof module === 'object' && module.exports) {
    module.exports = { isTikTok: isTikTok, vidOf: vidOf, stable: stable, sized: sized, appURL: appURL, needsHeal: needsHeal, HINT: HINT };
    return;
  }
  var W = root, D = W.document;
  if (W.LowiTikTok) return;

  function ios() {
    var n = W.navigator || {}, u = n.userAgent || '';
    return /iPhone|iPad|iPod/.test(u) || (n.platform === 'MacIntel' && n.maxTouchPoints > 1);
  }
  function standalone() {
    var on = function (w) { try { return w.navigator.standalone === true || !!(w.matchMedia && w.matchMedia('(display-mode: standalone)').matches); } catch (e) { return false; } };
    return on(W) || (W.top && W.top !== W && on(W.top));   /* the Studio is a frame inside the app */
  }
  function lang() {
    var l = '';
    try { l = (W.LowiLang && W.LowiLang.get && W.LowiLang.get()) || (D.documentElement && D.documentElement.lang) || 'en'; } catch (e) { l = 'en'; }
    l = String(l).slice(0, 2);
    return HINT[l] ? l : 'en';
  }
  function fnURL() {
    var c = W.LOWI_CFG; try { c = c || (W.parent && W.parent !== W && W.parent.LOWI_CFG); } catch (e) {} c = c || (typeof SBURL === 'string' ? { url: SBURL } : {});
    return c.url ? String(c.url).replace(/\/$/, '') + '/functions/v1/tiktok-meta' : '';
  }

  /* ---------- open in the TikTok app ---------- */
  var pending = null, left = false, webUntil = 0, hinted = null, oldText = '', restoreT = 0, sentAt = 0, HAS = 'lowi.tt.app';
  function has() { try { return W.localStorage.getItem(HAS) === '1'; } catch (e) { return false; } }
  function setHas(on) { try { if (on) W.localStorage.setItem(HAS, '1'); else W.localStorage.removeItem(HAS); } catch (e) {} }
  function restore() {
    if (hinted) { try { if (oldText === null) hinted.remove(); else hinted.textContent = oldText; } catch (e) {} }
    hinted = null; webUntil = 0;
  }
  /* the page went away within a minute after the tap: the TikTok app took it (also when the phone asked first and that took a while) */
  function gone() { if (pending) left = true; if (sentAt && Date.now() - sentAt < 60000) { sentAt = 0; setHas(true); restore(); } }
  function say(b, web) {
    webUntil = Date.now() + 30000;
    var slide = b && b.closest && b.closest('.fy-slide'), s = slide && slide.querySelector('.fy-out small'), made = false;
    if (!s && slide && slide.querySelector('.fy-out-t')) { s = D.createElement('small'); s.className = 'fy-tt-hint'; slide.querySelector('.fy-out-t').appendChild(s); made = true; }
    if (s) { restore(); webUntil = Date.now() + 30000; hinted = s; oldText = made ? null : s.textContent; s.textContent = HINT[lang()]; }
    else { var tell = typeof W.toast === 'function' ? W.toast : W.StudioShell && W.StudioShell.toast; if (typeof tell === 'function') { try { tell(HINT[lang()], 3200); } catch (e) {} } }
    try { W.clearTimeout(restoreT); restoreT = W.setTimeout(restore, 30000); } catch (e) {}
  }
  function stayed() {
    var b = pending; pending = null;
    if (!b || left || D.visibilityState === 'hidden') return;
    if (has()) { setHas(false); return; }   /* the app opened before: the phone may still be asking. Only if it stays like that twice in a row there is the way to the browser */
    say(b);
  }
  function send(app, btn) {
    pending = btn || true; left = false; sentAt = Date.now();
    api._go(app);
    try { W.setTimeout(stayed, 2500); } catch (e) {}
  }
  /* the number of a video that only has a short link: asked for once, kept on this phone */
  var KNOWN = 'lowi.tt.vid', asking = {};
  function book() { try { var o = JSON.parse(W.localStorage.getItem(KNOWN) || '{}'); return o && typeof o === 'object' && !Array.isArray(o) ? o : {}; } catch (e) { return {}; } }
  function known(url) { return String(book()[url] || ''); }
  function learn(url, vid) { try { var o = book(), k = Object.keys(o); while (k.length > 199) delete o[k.shift()]; o[url] = vid; W.localStorage.setItem(KNOWN, JSON.stringify(o)); } catch (e) {} }
  function find(url) {
    if (asking[url]) return asking[url];
    return (asking[url] = meta(url).then(function (m) { delete asking[url]; var v = vidOf({ url: '', meta: m }); if (v) learn(url, v); return v; }, function () { delete asking[url]; return ''; }));
  }
  /* true when the tap is taken care of (it went to the TikTok app, or the video's number is being looked up); false: open the https link as usual */
  function open(p, btn) {
    var url = String((p && p.url) || '');
    if (!ios() || !standalone() || !(isTikTok(url) || vidOf(p))) return false;
    if (webUntil && Date.now() < webUntil) { restore(); return false; }
    var app = appURL(vidOf(p) || known(url));
    if (app) { send(app, btn); return true; }
    if (btn && btn.getAttribute && btn.getAttribute('aria-busy') === 'true') return true;
    try { btn.setAttribute('aria-busy', 'true'); } catch (e) {}
    var over = false, end = function (v) { if (over) return; over = true; try { btn.removeAttribute('aria-busy'); } catch (e) {} if (v) send(appURL(v), btn); else say(btn); };
    find(url).then(end); try { W.setTimeout(function () { end(''); }, 5000); } catch (e) {}
    return true;
  }
  D.addEventListener('visibilitychange', function () { if (D.visibilityState === 'hidden') gone(); });
  D.addEventListener('pagehide', gone);
  /* plain links to a TikTok video, wherever they stand (profile, sources, lists; in the Studio too) */
  D.addEventListener('click', function (e) {
    var a = !e.defaultPrevented && e.target && e.target.closest ? e.target.closest('a[href]') : null, u = a && a.href;
    if (!u || !isTikTok(u) || (!vidOf({ url: u }) && !/^https?:\/\/(vm|vt)\.tiktok\.com\/|\/t\//i.test(u))) return;
    if (open({ url: u }, a)) e.preventDefault();
  });

  /* ---------- pictures ---------- */
  async function call(body) {
    var u = fnURL(); if (!u || W.navigator.onLine === false) return null;
    var c = W.AbortController ? new AbortController() : null, t = c ? W.setTimeout(function () { c.abort(); }, 12000) : 0;
    try {
      var r = await fetch(u, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), credentials: 'omit', signal: c ? c.signal : undefined });
      var j = await r.json().catch(function () { return null; });
      return j && j.meta ? j : null;
    } catch (e) { return null; } finally { if (t) W.clearTimeout(t); }
  }
  /* composer: the link's title, creator and stable picture before the post exists */
  async function meta(url) {
    if (!isTikTok(url)) return null;
    var j = await call({ url: String(url) });
    return j && j.meta ? j.meta : null;
  }
  function merge(p, m) {
    if (!p || !m) return;
    var o = p.meta && typeof p.meta === 'object' ? p.meta : (p.meta = {});
    ['thumb', 'vid'].forEach(function (k) { if (m[k]) o[k] = m[k]; });
    ['title', 'author', 'handle'].forEach(function (k) { if (!o[k] && m[k]) o[k] = m[k]; });
  }
  /* the slide (and My posts row) of that post gets its picture without a re-render */
  function paint(id, thumb) {
    var sel = '.fy-slide[data-id="' + String(id).replace(/["\\]/g, '') + '"] .fy-art-ext';
    Array.prototype.forEach.call(D.querySelectorAll(sel), function (box) {
      if (box.querySelector('img')) return;
      var img = D.createElement('img');
      img.alt = ''; img.decoding = 'async'; img.setAttribute('loading', 'lazy'); img.referrerPolicy = 'no-referrer';
      img.onerror = function () { if (img.src !== thumb) img.src = thumb; else img.remove(); };
      img.src = sized(thumb, 720, 1280);
      box.appendChild(img);
    });
  }
  var tried = {}, busy = 0, queue = [];
  try { tried = (o => o && typeof o === "object" ? o : {})(JSON.parse(W.sessionStorage.getItem('lowi.tt.tried') || '{}')); } catch (e) { tried = {}; }
  function mark(id) { tried[id] = 1; try { W.sessionStorage.setItem('lowi.tt.tried', JSON.stringify(tried)); } catch (e) {} }
  function pump(onMeta) {
    while (busy < 2 && queue.length) {
      var id = queue.shift(); busy++;
      call({ id: id }).then(function (id) { return function (j) {
        busy--;
        if (j && j.meta && stable(j.meta.thumb)) { try { onMeta && onMeta(id, j.meta); } catch (e) {} paint(id, j.meta.thumb); }
        pump(onMeta);
      }; }(id));
    }
  }
  /* posts in the shared table without their stable picture: ask the server once per post per session (at most 12 a run) */
  function heal(posts, onMeta) {
    var n = 0;
    (posts || []).forEach(function (p) {
      if (n >= 12 || !needsHeal(p) || tried[p.id]) return;
      mark(p.id); queue.push(p.id); n++;
    });
    pump(onMeta);
  }
  var api = W.LowiTikTok = { _go: function (u) { try { W.top.location.href = u; } catch (e) { W.location.href = u; } }, isTikTok: isTikTok, vidOf: vidOf, stable: stable, sized: sized, appURL: appURL, needsHeal: needsHeal,
    open: open, meta: meta, merge: merge, heal: heal, paint: paint, _stayed: stayed, HINT: HINT };
})(typeof window !== 'undefined' ? window : this);
