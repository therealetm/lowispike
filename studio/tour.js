/* studio/tour.js (30 Dec 2026): the Creator Studio's own guided tour. Words: studio/tour-words.js. Look: studio/tour.css (the bento card
   of the app's tour, ../tutorial.css .lt-low). Voice: studio/tour-voice/<lang>/<card>.mp3 (tools/studio-tour-voice/build.py).
   - Nothing starts by itself (DECISIONS.md 24 Dec 2026). A new person finds one tile at the top of the Studio, on whatever tab it opens:
     "How the Studio works". One tap plays the tour, its X puts it away. From then on the tile stands under
     More on the Studio tab, for good (a short line says so).
   - A card stands just above the app's bar; the real Studio stays visible above it, the thing it talks about has a ring. Nothing under
     the card can be pressed by accident; a tap on the ringed thing is "Next".
   - It reads itself aloud and goes on by itself after each card. Pause, the speaker button or going back stops that. Without sound
     nothing moves on by itself.
   - The phone's Back: a page the tour opened closes (one card back); otherwise the tour ends. Never two steps at once. */
(function (W, D) {
  'use strict';
  var K = W.StudioTourWords, P = W.StudioPages; if (!K || !P || W.StudioTour) return;
  var H = D.documentElement, HUB = /[?&]hub=1/.test(W.location.search);
  var L = (function () { var l = ''; try { l = localStorage.getItem('lowispike.lang') || ''; } catch (e) { } l = String(l || navigator.language || 'en').slice(0, 2).toLowerCase(); return l === 'de' || l === 'es' ? l : 'en'; })();
  var I = K.LANGS.indexOf(L), N = K.STEPS.length, KEY = 'lowi.studio.tour.v1', SOUND = 'lowi.tutorial.voice.v1';   /* one speaker switch for both tours */
  function get(k) { try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } }
  function put(k, v) { try { localStorage.setItem(k, v); } catch (e) { } }
  function u(k, o) { var s = K.UI[k][I]; for (var x in o) s = s.replace('{' + x + '}', o[x]); return s; }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return {'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]; }); }
  function name(s) { var c = W.StudioConnectCore; return s.replace(/\{n\}/g, c ? c.HELPER.name : ''); }
  var SV = 'viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"';
  var IC = {play: '<path d="M8 5.5v13l11-6.5z" fill="currentColor"/>', pause: '<path d="M8 5.5v13M16 5.5v13" stroke-width="4"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>',
    on: '<path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z" fill="currentColor"/><path d="M15.5 9a4.2 4.2 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11"/>', off: '<path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z" fill="currentColor"/><path d="M16 9.5l5 5M21 9.5l-5 5"/>'};
  function ic(n) { return '<svg ' + SV + '>' + IC[n] + '</svg>'; }

  /* ---------- the tile ---------- */
  function fresh() { return HUB && !get(KEY) && !on; }
  function tile(x) { return '<div class="stt-t"><button type="button" class="bx-t ' + (x ? 'bx-mid' : 'bx-low bx-end') + ' bx-k-teal stt-go" data-tour="start"><span class="bx-i" aria-hidden="true">' + ic('play') + '</span><span class="stt-tx"><b>' + esc(u('tile')) + '</b><small>' + esc(u('tileS')) + '</small></span></button>' +
    (x ? '<button type="button" class="stt-x" data-tour="later" aria-label="' + esc(u('later')) + '">' + ic('x') + '</button>' : '') + '</div>'; }
  /* home.js: over whatever tab is open while the person has never seen it; space.js: the last tile of the Studio tab after that */
  function topHTML() { return fresh() ? '<div class="bx stt-top">' + tile(true) + '</div>' : ''; }
  function endHTML() { return HUB && !fresh() ? tile(false) : ''; }
  function repaint() { try { W.StudioHome.repaint(); } catch (e) { } }

  /* ---------- the voice: one player for the whole tour, woken by the tap that starts it ---------- */
  var au = null, clips = {}, turn = 0, HUSH = '', timer = 0;
  function silence() { if (!HUSH) { var n = 400, b = new Uint8Array(44 + n), v = new DataView(b.buffer), w = function (o, x) { for (var i = 0; i < x.length; i++) b[o + i] = x.charCodeAt(i); };
    w(0, 'RIFF'); v.setUint32(4, 36 + n, true); w(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, 8000, true); v.setUint32(28, 8000, true); v.setUint16(32, 1, true); v.setUint16(34, 8, true); w(36, 'data'); v.setUint32(40, n, true); b.fill(128, 44);
    HUSH = URL.createObjectURL(new Blob([b], {type: 'audio/wav'})); } return HUSH; }
  /* fetched whole (the address never answers the piece an iPhone asks for, see school.js), kept for this visit */
  function clip(i) { var s = K.STEPS[i]; if (!s) return null; return clips[s.id] || (clips[s.id] = W.fetch('tour-voice/' + L + '/' + s.id + '.mp3').then(function (q) { if (!q.ok) throw new Error('http ' + q.status); return q.blob(); }).then(function (b) { return URL.createObjectURL(/^audio/.test(b.type) ? b : new Blob([b], {type: 'audio/mpeg'})); }).catch(function () { delete clips[s.id]; return ''; })); }
  function loud() { return get(SOUND) !== '0'; }
  function hush() { turn++; clearTimeout(timer); if (au) try { au.pause(); } catch (e) { } }
  function play() { var p = null; try { p = au.play(); } catch (e) { } if (p && p.catch) p.catch(function () { }); }
  function wake() { if (!au) { au = new W.Audio(); au.preload = 'auto'; } if (loud()) { au.src = silence(); au.onended = null; play(); } }
  function say() {
    hush(); if (!on || paused || !loud() || !au) return; var me = turn, i = at;
    clip(i).then(function (url) {
      if (me !== turn || !url) return; au.src = url;
      au.onended = function () { if (me !== turn || K.STEPS[i].last) return; timer = setTimeout(function () { if (me === turn && on && !paused) go(i + 1); }, 900); };
      play(); clip(i + 1);
    });
  }

  /* ---------- the tour ---------- */
  var on = false, at = 0, paused = false, ui = null, opened = '', tick = 0, seen = 0;
  function start() {
    if (on || !HUB) return; on = true; at = 0; paused = false; wake(); clip(0);
    var m = D.createElement('i'); m.id = 'stTour'; m.hidden = true; D.body.appendChild(m);   /* the tour's one Back step (pages.js) */
    ui = D.createElement('div'); ui.id = 'stTourUI'; ui.innerHTML = '<div class="stt-ring" hidden></div><section class="stt-card" role="dialog" aria-live="polite" tabindex="-1"></section>';
    D.body.appendChild(ui); ui.addEventListener('click', tap); H.classList.add('stt-on'); P.sync();
    tick = setInterval(watch, 200); W.addEventListener('scroll', ring, true); W.addEventListener('resize', ring); show();
  }
  function shutPage() { if (!opened) return; var id = opened; opened = ''; if (P.get(id)) P.close(id); }
  /* how: 'done' (the last card, Skip) counts as seen; '' (the phone's Back, the Studio left) does too: it was started on purpose and the
     tile stays at the bottom of the Studio tab */
  function close() {
    if (!on) return; on = false; hush(); clearInterval(tick); W.removeEventListener('scroll', ring, true); W.removeEventListener('resize', ring);
    if (au) { try { au.removeAttribute('src'); au.load(); } catch (e) { } au = null; }
    shutPage(); if (ui) ui.remove(); ui = null; var m = D.getElementById('stTour'); if (m) m.remove(); H.classList.remove('stt-on', 'stt-page'); put(KEY, 'seen'); P.sync(); repaint();
  }
  function go(i) { if (!on) return; if (i < 0) i = 0; if (i >= N) return close(); at = i; show(); }
  function show() {
    var s = K.STEPS[at], c = ui.querySelector('.stt-card'), first = !at;
    if (opened && opened !== s.page) shutPage();
    if (W.StudioHome && W.StudioHome.showTab) W.StudioHome.showTab(s.tab);
    if (s.page && !opened && (s.page === 'plan' ? W.StudioPlan : W.StudioRemix)) { if (s.page === 'plan') W.StudioPlan.open(); else W.StudioRemix.open({format: 'talk'}); opened = s.page; seen = Date.now(); }
    H.classList.toggle('stt-page', !!opened);
    c.setAttribute('aria-label', name(s.t[I]));
    c.innerHTML = '<header><span class="stt-n">' + esc(u('count', {k: at + 1, n: N})) + '</span>' + (s.last ? '' : '<button type="button" class="stt-skip" data-tour="skip">' + esc(u('skip')) + '</button>') + '</header>' +
      '<div class="stt-h"><h2>' + esc(name(s.t[I])) + '</h2><button type="button" class="stt-snd" data-tour="sound"></button></div><p>' + esc(name(s.s[I])) + '</p>' +
      '<div class="stt-b' + (s.last ? ' is-last' : '') + '">' + (s.last ? '<button type="button" class="stt-btn is-go" data-tour="first">' + esc(u('first')) + '</button><button type="button" class="stt-btn" data-tour="skip">' + esc(u('close')) + '</button>'
        : (first ? '' : '<button type="button" class="stt-btn" data-tour="back">' + esc(u('back')) + '</button>') + '<button type="button" class="stt-btn is-sq" data-tour="pause"></button><button type="button" class="stt-btn is-go" data-tour="next">' + esc(u('next')) + '</button>') + '</div>';
    faces(); W.scrollTo(0, 0); shown = Date.now(); watch(); say();
    try { c.querySelector('.is-go').focus({preventScroll: true}); } catch (e) { }
  }
  function faces() {
    var c = ui && ui.querySelector('.stt-card'); if (!c) return; var a = c.querySelector('.stt-snd'), b = c.querySelector('[data-tour="pause"]'), l = loud();
    a.innerHTML = ic(l ? 'on' : 'off'); a.setAttribute('aria-label', u(l ? 'sound' : 'mute'));
    if (b) { b.hidden = !l; b.innerHTML = ic(paused ? 'play' : 'pause'); b.setAttribute('aria-label', u(paused ? 'go' : 'pause')); }
  }
  /* ---------- the ring: around the first thing of the list that is on the screen; the page scrolls once so that it stands above the card ---------- */
  var shown = 0;
  function thing() {
    var s = K.STEPS[at], l = s.page && !opened && s.instead ? s.instead : s.at, i, e, q;
    for (i = 0; i < l.length; i++) { q = D.querySelectorAll(l[i]); for (e = 0; e < q.length; e++) if (q[e].getClientRects().length) return q[e]; }
    return null;
  }
  function ring() {
    if (!ui) return; var r = ui.querySelector('.stt-ring'), e = thing(); if (!e) { r.hidden = true; return; }
    var b = e.getBoundingClientRect(), top = ui.querySelector('.stt-card').getBoundingClientRect().top, y = Math.max(4, b.top - 4), h = Math.min(b.bottom + 4, top - 6) - y;
    r.hidden = h < 12; r.style.cssText = 'left:' + Math.max(3, b.left - 4) + 'px;top:' + y + 'px;width:' + Math.min(W.innerWidth - 6, b.width + 8) + 'px;height:' + h + 'px';
  }
  function watch() {
    if (!ui) return;
    /* the phone's Back closed the page this card had opened: one card back */
    if (opened && Date.now() - seen > 250 && !P.get(opened)) { opened = ''; return go(at - 1); }
    /* once per card, and again while the browser is still putting the page back after a closed page (1.5 s); then the scroll is the person's */
    var e = thing(); if (e && Date.now() - shown < 1500) { var b = e.getBoundingClientRect(), top = ui.querySelector('.stt-card').getBoundingClientRect().top, pg = opened ? P.get(opened) : null, bar = 84;
      if (b.top < bar - 2 && b.height < top - bar || b.bottom > top - 10) { var by = b.top - bar - Math.max(0, (top - bar - b.height) / 2); if (Math.abs(by) > 2) (pg || W).scrollBy(0, by); } }
    ring();
  }
  function tap(e) {
    var b = e.target.closest('[data-tour]'), r, g; e.stopPropagation();
    if (!b) { r = ui.querySelector('.stt-ring'); g = r.hidden ? null : r.getBoundingClientRect(); if (g && !K.STEPS[at].last && !e.target.closest('.stt-card') && e.clientX >= g.left && e.clientX <= g.right && e.clientY >= g.top && e.clientY <= g.bottom) go(at + 1); return; }
    act(b.getAttribute('data-tour'));
  }
  function act(k) {
    if (k === 'start') return start();
    if (k === 'later') { put(KEY, 'later'); repaint(); try { W.STUDIO.toast(u('where')); } catch (e) { } return; }
    if (!on) return;
    if (k === 'next') { paused = false; return go(at + 1); }
    if (k === 'back') { paused = false; return go(at - 1); }
    if (k === 'skip') return close();
    if (k === 'first') { close(); setTimeout(function () { var b = D.querySelector('[data-h="pfood"]'); if (b) b.click(); }, 60); return; }
    if (k === 'pause') { paused = !paused; if (paused) { clearTimeout(timer); if (au) try { au.pause(); } catch (e) { } } else if (au && au.src && au.currentTime > 0 && !au.ended) play(); else say(); return faces(); }
    if (k === 'sound') { put(SOUND, loud() ? '0' : '1'); if (loud()) { paused = false; if (!au) wake(); say(); } else hush(); return faces(); }
  }
  D.addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('.stt-t [data-tour]'); if (b) { e.preventDefault(); act(b.getAttribute('data-tour')); } });
  /* the app put away: quiet, and on from the same word when it is back. Another room of the app chosen: the tour is over */
  D.addEventListener('visibilitychange', function () { if (!on || paused || !au || !loud()) return; if (D.hidden) { clearTimeout(timer); try { au.pause(); } catch (e) { } } else if (au.ended) say(); else play(); });
  try { if (W.parent !== W) W.parent.addEventListener('lowi:studio-frame', function (e) { if (e.detail && e.detail.open === false) close(); }); } catch (e) { }
  W.StudioTour = {start: start, close: close, isOn: function () { return on; }, step: function () { return on ? K.STEPS[at].id : ''; }, topHTML: topHTML, endHTML: endHTML};
})(window, document);
