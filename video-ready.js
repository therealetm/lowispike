/* video-ready.js (29 Dec 2026, night): "Your video is ready", inside the app.
   Emmanuel, 29 Dec 2026: "When the video is done, send a notification inside the app saying the video is ready, how long it took in
   total, and exactly what was spent." So this is the one note that may appear without a tap (DECISIONS.md "nothing pops up by itself"
   names it): only for a video this person asked their assistant for, once for the preview and once for the finished video.
   - It runs in the app and in the Studio (studio/index.html): whichever of the two is on screen shows it, never both.
   - It asks the server only while something is really on its way (the Studio keeps that list on this phone, studio/ai-shelf.js), or a few
     times an hour while "Always approve" is on. Nobody else's phone asks anything.
   - It stays away from the game, the camera, the start gate, the tour, typing, and from the page that shows this very video.
   - After 20 seconds it goes by itself; the video keeps its "New" on the Studio's front page.
   The words come from the server (supabase/functions/studio-mcp "jobs_news"), so the cost is said the same way everywhere.
   31 Dec 2026: the same note says once that the video tool's break is over (id "hour"); a tap opens "What you have left".
   1 Jan 2027: and once when the cut of a finished video is here (phase "edited…", after the person's own tap on Edit).
   A tapped phone notification (?n1go=studio) opens the same video. */
(function (W, D) {
  'use strict';
  if (W.LowiVideoReady) return;
  var OFF = false, H = D.documentElement, API = 'https://vnfwmifmsfecascwaody.supabase.co/functions/v1/studio-mcp', EVERY = 45000, SLOW = 600000, STAY = 20000;
  var HIDE = ['lr-on', 'lr-wait', 'rd-studcam', 'rd-camon', 'rd-typing', 'gate-up', 'gate-boot', 'g1-touring', 'hn-rite', 'evc-open', 'herb-evolving'];
  var STUDIO = /\/studio\//.test(W.location.pathname), timer = 0, goT = 0, el = null, at = 0, busy = false;
  function read(k) { var o = null; try { o = JSON.parse(W.localStorage.getItem(k) || 'null'); } catch (e) { } return o && typeof o === 'object' && !Array.isArray(o) ? o : {}; }
  function write(k, v) { try { W.localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } }
  var LIST = 'lowi.studio.ai.list.v1', TOLD = 'lowi.studio.ai.told.v1';
  function me() { var a = read('lowi.auth'), u = a.user; return u && u.id && !u.is_anonymous && a.access_token && (!a.expires_at || a.expires_at * 1000 > Date.now() + 5000) ? {id: String(u.id), key: a.access_token} : null; }
  function mine() { var u = me(), l = read(LIST); return u && l.u === u.id ? l : null; }
  function waits(l) { return !!l && Array.isArray(l.l) && l.l.some(function (j) { return j.state === 'queued' || j.state === 'working' || j.state === 'approved' || !!j.ed && Date.now() - new Date(j.ed.at).getTime() < 864e5; }); }
  /* the Studio saw it arrive before this file asked: then only the words are missing */
  function phase(x) { return x.state === 'preview_ready' ? 'preview' : x.state === 'official_ready' || x.state === 'ready' ? 'official' : ''; }
  function fresh(l) { var o = read(TOLD); return !l || !Array.isArray(l.l) ? [] : l.l.filter(function (x) { return phase(x) && !o[x.id + ':' + phase(x)] && Date.now() - new Date(x.at).getTime() < 2 * 864e5; }); }
  function lang() { var l = ''; try { l = STUDIO ? (W.STUDIO && W.STUDIO.L) : (W.LowiLang && W.LowiLang.get && W.LowiLang.get()); l = l || W.localStorage.getItem('lowispike.lang') || ''; } catch (e) { } l = String(l || H.lang || 'en').slice(0, 2); return l === 'de' || l === 'es' ? l : 'en'; }
  /* is this window the one the person looks at? */
  function front() {
    if (D.hidden) return false;
    if (STUDIO) {
      try { var fe = W.parent !== W ? W.frameElement : null; if (fe && fe.parentNode && fe.parentNode.classList.contains('rdsf-pre')) return false; } catch (e) { }
      return H.classList.contains('st-hub');      /* not over the camera */
    }
    var F = W.LowiStudioFrame; return !(F && F.isOpen && F.isOpen());
  }
  /* the setup pages (birthday, consent) come first too */
  function free() { return front() && !D.getElementById('r2ob') && !HIDE.some(function (c) { return H.classList.contains(c); }) && !(D.activeElement && /^(INPUT|TEXTAREA)$/.test(D.activeElement.tagName)); }
  function told(id, phase) { var o = read(TOLD), k = id + ':' + phase; if (o[k]) return; o[k] = 1; var ks = Object.keys(o); if (ks.length > 80) ks.slice(0, ks.length - 80).forEach(function (x) { delete o[x]; }); write(TOLD, o); if (el && el.__k === k) away(); }

  function ask() {
    var u = me(); if (!u) return Promise.resolve(null); at = Date.now(); busy = true;
    return fetch(API, {method: 'POST', cache: 'no-store', headers: {'Content-Type': 'application/json', Authorization: 'Bearer ' + u.key}, body: JSON.stringify({action: 'jobs_news', lang: lang()})})
      .then(function (r) { return r.ok ? r.json() : null; }).then(function (j) { busy = false; return j && me() && me().id === u.id ? j : null; }, function () { busy = false; return null; });
  }
  /* the list on the phone follows, so the asking ends when nothing is on its way any more */
  function follow(j) {
    var l = mine(), st = j.states || {}; if (!l || !Array.isArray(l.l)) return; var ch = false;
    l.l = l.l.filter(function (x) { if (st[x.id]) return true; ch = true; return false; });
    l.l.forEach(function (x) { if (st[x.id] !== x.state) { x.state = st[x.id]; if (x.state !== 'working' && x.state !== 'approved') x.video = true; ch = true; } if (x.ed && (j.news || []).some(function (n) { return n && n.id === x.id && /^edited/.test(n.phase) && +n.at >= new Date(x.ed.at).getTime(); })) { x.ed = null; ch = true; } });
    if (typeof j.always === 'boolean' && l.al !== j.always) { l.al = j.always; ch = true; } if (ch) write(LIST, l);
  }
  function look() {
    if (OFF || busy || el) return next(); var l = mine(), came = fresh(l), gap = came.length ? 4000 : waits(l) ? EVERY : l && l.al ? SLOW : 0;
    if (!gap || !free() || Date.now() - at < gap) return next();
    ask().then(function (j) { if (j) { follow(j); var o = read(TOLD), n = (j.news || []).filter(function (x) { return x && x.id && !o[x.id + ':' + x.phase]; })[0]; if (n && free()) show(n);
      /* older than a day: no note any more, and no more asking for it */
      came.forEach(function (x) { if (!(j.news || []).some(function (y) { return y.id === x.id; })) told(x.id, phase(x)); }); } next(); });
  }
  function next() { clearTimeout(timer); timer = setTimeout(look, 9000); }

  function away() { var e = el; el = null; clearTimeout(goT); if (!e) return; e.classList.remove('is-on'); setTimeout(function () { e.remove(); }, 260); }
  function css() {
    if (D.getElementById('lvrCss')) return; var s = D.createElement('style'); s.id = 'lvrCss';
    s.textContent = '#lvr{position:fixed;z-index:2147483400;left:12px;right:12px;top:calc(env(safe-area-inset-top,0px) + 10px);max-width:460px;margin:0 auto;display:flex;align-items:stretch;border-radius:20px;overflow:hidden;' +
      'background:rgba(7,33,45,.97);border:1px solid rgba(111,226,210,.5);box-shadow:0 14px 40px rgba(0,0,0,.5);color:#fff;font-family:-apple-system,BlinkMacSystemFont,"SF Pro Text",system-ui,sans-serif;opacity:0;transform:translateY(-14px);transition:opacity .22s ease,transform .22s ease}' +
      /* under the round Back button, never behind it (the app's, and a page of the Studio) */
      'html.lw-bx-on #lvr,html.st-paged #lvr{top:calc(env(safe-area-inset-top,0px) + 68px)}#lvr.is-on{opacity:1;transform:none}#lvr button{margin:0;border:0;background:none;color:inherit;font:inherit;cursor:pointer;-webkit-tap-highlight-color:transparent}' +
      '#lvr .lvr-go{flex:1;min-width:0;display:flex;align-items:center;gap:12px;padding:10px 4px 10px 10px;text-align:left}' +
      '#lvr .lvr-p{flex:0 0 44px;width:44px;height:62px;border-radius:11px;background:linear-gradient(165deg,#1d5560,#0a2a36) center/cover;display:grid;place-items:center}#lvr .lvr-p svg{width:26px;height:26px;filter:drop-shadow(0 1px 4px rgba(0,0,0,.6))}' +
      '#lvr .lvr-t{min-width:0;display:grid;gap:2px}#lvr b{font-size:16.5px;line-height:1.2;font-weight:750}#lvr small{font-size:13.5px;line-height:1.3;color:rgba(255,255,255,.82)}' +
      '#lvr em{font-style:normal;font-size:14.5px;font-weight:750;color:#7fe7d2}#lvr .lvr-x{flex:0 0 48px;display:grid;place-items:center;color:rgba(255,255,255,.75)}#lvr .lvr-x svg{width:20px;height:20px}' +
      '#lvr button:focus-visible{outline:2px solid #7fe7d2;outline-offset:-3px;border-radius:18px}@media (prefers-reduced-motion:reduce){#lvr{transition:none;transform:none}}';
    D.head.appendChild(s);
  }
  /* n: {id, phase, t, b, w (Watch), x (Close)} */
  function show(n) {
    if (STUDIO && W.StudioHandoff && W.StudioHandoff.shows && W.StudioHandoff.shows(n.id)) return told(n.id, n.phase);
    /* 31 Dec 2026: the report on the Studio's front page says it already: no second message on top of it */
    if (STUDIO && W.StudioShelf && W.StudioShelf.shows && W.StudioShelf.shows(n.id)) return told(n.id, n.phase);
    if (STUDIO && n.id === 'hour' && W.StudioPages && W.StudioPages.get('plan')) return told(n.id, n.phase);
    css(); el = D.createElement('div'); el.id = 'lvr'; el.__k = n.id + ':' + n.phase; el.setAttribute('role', 'status');
    var pics = read('lowi.studio.ai.pics3.v1'), pic = pics[Object.keys(pics).filter(function (k) { return k.indexOf(n.id + '-o') === 0; }).pop()] || pics[n.id], go = D.createElement('button'), x = D.createElement('button'), p = D.createElement('span'), tx = D.createElement('span');
    go.type = x.type = 'button'; go.className = 'lvr-go'; x.className = 'lvr-x'; p.className = 'lvr-p'; tx.className = 'lvr-t'; p.setAttribute('aria-hidden', 'true');
    if (/^data:image\/jpeg/.test(pic || '')) p.style.backgroundImage = 'url("' + pic + '")'; p.innerHTML = n.id === 'hour' ? '<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="8.500"/><path d="M12 7.500V12l3 2"/></svg>' : '<svg viewBox="0 0 24 24"><path d="M8 5.5v13l11-6.5z" fill="#fff"/></svg>';
    [['b', n.t], ['small', n.b], ['em', n.w]].forEach(function (a) { var e = D.createElement(a[0]); e.textContent = String(a[1] || ''); tx.appendChild(e); });
    x.setAttribute('data-no-bx', '1');      /* its own X: the app's round Back stays what it was (bottom-close.js) */
    x.setAttribute('aria-label', String(n.x || 'Close')); x.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
    go.appendChild(p); go.appendChild(tx); el.appendChild(go); el.appendChild(x); D.body.appendChild(el);
    go.addEventListener('click', function () { told(n.id, n.phase); away(); open(n.id); }); x.addEventListener('click', away);
    var o = read(TOLD); o[n.id + ':' + n.phase] = 1; write(TOLD, o);
    void el.offsetWidth; el.classList.add('is-on'); goT = setTimeout(away, STAY);
  }
  function open(id) {
    if (STUDIO) { if (id === 'hour') { if (W.StudioPlan) W.StudioPlan.open(); } else if (W.StudioShelf) W.StudioShelf.open(id); return; }
    var F = W.LowiStudioFrame; if (id === 'hour' ? F && F.open && F.open() !== false : F && F.video && F.video(id)) return;
    try { W.sessionStorage.setItem('lowi.studio.ai.go', id); } catch (e) { } W.location.href = 'studio/?hub=1';
  }
  /* a tapped phone notification: the newest video there is news about; without one, the Studio itself */
  function push(n) {
    n = n || 0; if (HIDE.some(function (c) { return /gate|tour/.test(c) && H.classList.contains(c); }) || !me()) { if (n < 40) setTimeout(function () { push(n + 1); }, 500); return; }
    ask().then(function (j) { var x = j && (j.news || [])[0]; if (x) { told(x.id, x.phase); return open(x.id); } var F = W.LowiStudioFrame; if (F && F.open) F.open(); });
  }
  W.LowiVideoReady = {told: told, look: look, push: push, _show: show};
  if (STUDIO) { try { var g = W.sessionStorage.getItem('lowi.studio.ai.go'); if (g) { W.sessionStorage.removeItem('lowi.studio.ai.go'); setTimeout(function () { open(g); }, 900); } } catch (e) { } }
  D.addEventListener('visibilitychange', function () { if (!D.hidden) { at = Math.min(at, Date.now() - EVERY); clearTimeout(timer); timer = setTimeout(look, 1500); } });
  timer = setTimeout(look, 6000);
})(window, document);
