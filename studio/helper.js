/* studio/helper.js (30 Dec 2026): one tap in the Studio, and the result lands where the tap was.
   Changed the same evening (DECISIONS.md "instant things: the app's own AI again"): the instant things (a video's words, a translation,
   a few texts, a cut) are answered inside the request by the app's own AI, one of the person's daily share (ai-share.js shows it). This
   file only steps in when the person's OWN assistant has the job: the big things, and an instant one the app's AI could not take. New
   answers it explains: 429 share_used (today's share is used up) and 429 busy, each with "connect" as the way to go on at once.
   Emmanuel, 30 Dec 2026: "The user stays inside LOWiSPIKE the whole time. They never switch to another app to get their result" ·
   "tap in LOWiSPIKE -> Muse does it in the background -> result lands in LOWiSPIKE in place, with live status (working / done / failed +
   retry)" · "No agent connected = connect screen" · "if nothing picks a job up, surface it honestly and recover automatically".
   How: the Studio's files go on calling fetch() as they always did. This file stands in the middle (after studio/member.js) for the
   requests that need an AI (NEEDS). It gives the tap a name (ask_id), and when the server says 202 "your assistant has it" it
   watches (studio-mcp ask_state) and sends the same request again the moment the answer is in. The caller only ever sees that last
   answer: a text, a cut, a voice. Three things a caller may get instead, each with a plain reason in `error`:
     connect_first  nobody is connected and the person closed the connect page   stopped  they tapped Stop
     helper_failed  the assistant said that it cannot do it, or never answered (`why`)
   A tap keeps its name until its answer was handed over (localStorage lowi.studio.asks.v1, no words of the person in it): the same tap
   after the app was closed finds the answer that came in the meantime.
   What is seen: one slim line at the bottom (#shBar) while something is on its way: what it is, what the assistant is doing, a clock,
   Stop. When nobody took it after QUIET seconds it says so; a tap shows three steps and the button that copies the order and opens the
   assistant. Never over the camera: there the hook is on the picture, and the camera says it on its own button (studio/cam.js).
   Words: studio/connect-core.js (hp...). Style: studio/connect.css (.sh-). Nothing here opens by itself: the connect page only comes
   right after a tap (studio/paywall.js tapped), otherwise the line has the button. */
(function () {
  'use strict';
  var W = window, D = document; if (W.StudioHelper || !W.fetch) return;
  var F0 = W.fetch.bind(W), KEY = 'lowi.studio.asks.v1', DAY = 36 * 3600e3, RX = /\/functions\/v1\/(studio-ai|ai-media|knowledge|knowledge-voice)(?:\?|$)/;
  var NEEDS = {
    'studio-ai': ['write', 'translate', 'captions', 'spoken', 'transcribe', 'edit', 'words', 'remix', 'style', 'fill', 'pack', 'find', 'sheet', 'talk'],
    'ai-media': ['plan', 'remix_read', 'remix_script', 'remix_hook'],
    'knowledge': ['ask'], 'knowledge-voice': ['voice']
  };
  var JOBS = [], JOIN = null, NOTE = null, tockT = 0, lineT = 0, shareT = 0, HUSH = 0, WAKE = {url: '', at: 0, ask: null}, COPIED = 0;
  function core() { return W.StudioConnectCore; }
  function lang() { var C = core(), S = W.STUDIO; return C ? C.langOf(S && S.L) : 'en'; }
  function H() { var C = core(); return C ? C.HELPER : {name: ''}; }
  function t(k, o) { var C = core(); o = o || {}; o.n = H().name; return C ? C.t(k, lang(), o) : ''; }
  function esc(x) { return String(x == null ? '' : x).replace(/[&<>"']/g, function (c) { return {'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]; }); }
  function wants(fn, b) { return !!(b && NEEDS[fn] && NEEDS[fn].indexOf(b.action) >= 0 && (b.action !== 'plan' || b.room === 'studio')); }

  /* ---------- the name of a tap ---------- */
  function uuid() { if (W.crypto && crypto.randomUUID) return crypto.randomUUID(); var h = ''; for (var i = 0; i < 32; i++) h += Math.floor(Math.random() * 16).toString(16); return h.slice(0, 8) + '-' + h.slice(8, 12) + '-4' + h.slice(13, 16) + '-8' + h.slice(17, 20) + '-' + h.slice(20); }
  /* a fingerprint of what was asked (a long recording is looked at every few letters), never the words themselves */
  function print(x) { var a = 0x811c9dc5, b = 0x1b873593, i, step = Math.max(1, Math.floor(x.length / 400000)), c; for (i = 0; i < x.length; i += step) { c = x.charCodeAt(i); a = Math.imul(a ^ c, 16777619); b = Math.imul(b ^ c, 2654435761) + i | 0; } return (a >>> 0).toString(36) + (b >>> 0).toString(36) + '.' + x.length.toString(36); }
  function kept() { var o; try { o = JSON.parse(localStorage.getItem(KEY) || '{}'); } catch (e) { } o = o && typeof o === 'object' && !Array.isArray(o) ? o : {}; Object.keys(o).forEach(function (k) { if (!o[k] || !o[k].id || Date.now() - o[k].at > DAY) delete o[k]; }); return o; }
  function keep(o) { try { if (Object.keys(o).length) localStorage.setItem(KEY, JSON.stringify(o)); else localStorage.removeItem(KEY); } catch (e) { } }
  function nameFor(key, b) { if (b.action === 'write') return b.run; var o = kept(); if (!o[key]) { o[key] = {id: uuid(), at: Date.now()}; var g = placeOf(b); if (g) o[key].go = g; keep(o); } return o[key].id; }
  /* where this tap was made, so that a result that came while the app was closed opens there again with one tap ("Show it") */
  function own1(k) { return k === 'pack' || k === 'find' || k === 'sheet' || k === 'talk'; }   /* these two have a page of their own: studio/pack.js, studio/find.js (31 Dec 2026) */
  function placeOf(b) {
    var P = W.StudioPages, t = P && P.top ? P.top() : null, id = t ? t.id : '';
    return own1(b.action) ? {k: b.action} : /^remix_/.test(b.action) || b.watch ? {k: 'remix'} : b.action === 'words' && b.link && id === 'pg-dltx' ? {k: 'words', v: b.link} : b.action === 'style' && b.text ? {k: 'style', v: b.text} : null;
  }
  function show(g) {
    if (g.k === 'words' && W.StudioHome && W.StudioHome.words) return W.StudioHome.words(g.v);
    if (g.k === 'style' && W.StudioStyle) { if (W.StudioStyle.open({text: g.v}) !== false) W.StudioStyle.write(); return; }
    if (g.k === 'remix' && W.StudioRemix) W.StudioRemix.open();
  }
  function forget(j) { var o = kept(); if (o[j.key]) { delete o[j.key]; keep(o); } }

  /* ---------- one tap ---------- */
  function add(j) { JOBS.push(j); NOTE = null; paint(); return j; }
  /* a look every second while there is something to say */
  function beat() { var on = JOBS.length || NOTE; if (on && !tockT) tockT = setInterval(tock, 1000); else if (!on && tockT) { clearInterval(tockT); tockT = 0; } }
  function gone(j) { var i = JOBS.indexOf(j); if (i >= 0) JOBS.splice(i, 1); if (!JOBS.length) BIG = false; paint(); }
  function answer(status, body) { return new Response(JSON.stringify(body), {status: status, headers: {'Content-Type': 'application/json'}}); }
  function go(u, init, fn, b) {
    var j = {key: fn + ':' + print(JSON.stringify(b)), kind: b.action, t0: Date.now(), s: null, off: false, shown: false};
    j.id = nameFor(j.key, b); b = Object.assign({}, b, {ask_id: j.id, ui: lang()});
    return new Promise(function (ok, no) {
      var sig = init.signal, opt = Object.assign({}, init), tries = 0; delete opt.signal; delete opt.onShow; delete opt.quiet;
      j.end = function (r) { if (j.off) return; j.off = true; gone(j); ok(r); };
      j.stop = function () { if (j.off) return; HUSH = Date.now(); cancel(j); j.end(answer(410, {ok: false, error: 'stopped'})); };
      var drop = function () { if (j.off) return; j.off = true; if (j.shown) cancel(j); gone(j); var e = new Error('Aborted'); e.name = 'AbortError'; no(e); };
      if (sig) { if (sig.aborted) return drop(); sig.addEventListener('abort', drop); }
      (function send(again) {
        /* asked again: the recording itself is with the assistant already, only its name is needed */
        var x = again && b.audio ? Object.assign({}, b, {audio: ''}) : b;
        F0(u, Object.assign({}, opt, {body: JSON.stringify(x)})).then(function (r) {
          if (j.off) return; tries = 0; j.lost = false;
          if (r.status === 202) return r.json().then(function (w) {
            if (j.off) return; if (!j.shown) { j.shown = true; add(j); }
            if (w && w.show && init.onShow) try { init.onShow(w.show); } catch (e) { }
            watch(j, function () { send(true); });
          });
          /* quiet: a voice the video can do without never opens the connect page (studio/food-video.js) */
          if (r.status === 428 && init.quiet) { forget(j); return j.end(r); }
          if (r.status === 428) return connect(j).then(function (on) { if (j.off) return; if (on) return send(again); forget(j); if (j.shown) gone(j); if (b.action !== 'plan') note('off');      /* the Food video's page says it itself and has a box to type in: the bar lay on that box */
            j.end(r); });
          /* the app's own AI: today's share is used up, or it is full right now */
          if (r.status === 429) { forget(j); return r.clone().json().then(function (e) { if (e && e.error === 'share_used') { if (AS()) AS().took({of: e.of, left: 0, until: e.until, member: e.member}); if (!init.quiet) note('used'); } else if (e && e.error === 'busy' && !init.quiet) note('busy'); }, function () { }).then(function () { j.end(r); }); }
          if (r.ok) share();
          forget(j); if (r.status === 502 || r.status === 422) return r.clone().json().then(function (e) { if (!own1(b.action) && !init.quiet && e && (e.error === 'helper_failed' || e.error === 'yt_unreadable')) note('fail', e.why); }, function () { }).then(function () { j.end(r); });
          j.end(r);
        }).catch(function (e) {
          if (j.off) return;
          /* before the server had it, the caller decides (it always did); afterwards this file goes on until the phone is online again */
          if (!j.shown) { j.off = true; return no(e); }
          j.lost = true; paint(); setTimeout(function () { if (!j.off) send(true); }, Math.min(15000, 2000 * ++tries));
        });
      })(false);
    });
  }
  /* the bar of today's share, asked again once a tap was answered */
  function AS() { return W.LowiAiShare || null; }
  function share() { clearTimeout(shareT); shareT = setTimeout(function () { if (AS()) AS().load(true); }, 700); }
  function cancel(j) { forget(j); var CN = W.StudioConnect; if (CN) CN.call({action: 'ask_stop', ask: j.id}).catch(function () { }); }
  /* look until it is answered (or cannot be). The server holds the question open and answers the moment something changed. Not while
     the phone shows something else: then its own notification says that it is ready. */
  function watch(j, then) {
    var CN = W.StudioConnect; if (j.off) return;
    if (!CN || D.hidden) { j.look = function () { j.look = null; watch(j, then); }; if (!CN) setTimeout(function () { if (j.look) j.look(); }, 400); return; }
    var at = Date.now();
    CN.call({action: 'ask_state', ask: j.id, seen: j.s ? j.s.key : '', wait: 18}).then(function (s) {
      if (j.off) return; j.lost = false; j.s = s; j.at = Date.now(); paint();
      if (s.state !== 'queued' && s.state !== 'working') return then();
      setTimeout(function () { watch(j, then); }, Math.max(0, 900 - (Date.now() - at)));
    }, function (e) {
      if (j.off) return; if (/^(sign_in|members_only)$/.test(String(e && e.message))) return then();
      j.lost = true; paint(); setTimeout(function () { watch(j, then); }, 3500);
    });
  }
  D.addEventListener('visibilitychange', function () { if (D.hidden) return; JOBS.slice().forEach(function (j) { if (j.look) j.look(); }); hello(); });

  /* ---------- connect once ---------- */
  function tapped() { return !W.StudioPaywall || !W.StudioPaywall.tapped || W.StudioPaywall.tapped(); }
  /* -> true when an assistant is connected now. Several taps share one page. */
  function connect(j, tap) {
    var HO = W.StudioHandoff, CN = W.StudioConnect; if (!HO || !CN) return Promise.resolve(false);
    if (JOIN) return JOIN;
    if (!tap && !tapped()) return Promise.resolve(false);
    JOIN = new Promise(function (ok) {
      var on = false;
      HO.open({why: true, onJoin: function () { on = true; setTimeout(function () { if (W.StudioPages && W.StudioPages.get('handoff')) W.StudioPages.close('handoff'); else ok(true); }, 1400); },
        onClose: function () { if (on) return ok(true); CN.links(true).then(function (n) { ok(n > 0); }, function () { ok(false); }); }});
    }).then(function (on) { JOIN = null; if (on) hello(true); return on; });
    return JOIN;
  }

  /* ---------- the line ---------- */
  /* a caller that writes the reason beside its button: what happened with the person's own assistant, or '' for everything else */
  function whyOf(e) {
    var m = String(e && e.message || e || '');
    return m === 'connect_first' ? t('hpOff') + '. ' + t('hpOffS') : m === 'helper_failed' ? t('hpFail') + '. ' + t('hpAgain') : m === 'helper_full' || m === 'helper_day' ? t('hpFull') : m === 'app_old' ? t('hpOld') : m === 'stopped' ? t('hpDid') : m === 'share_used' ? t('hpUsed') + '. ' + used() : m === 'busy' ? t('hpBusy') + '. ' + t('hpBusyS') : '';
  }
  function used() { var w = AS() && AS().when(); return w ? t('hpUsedS', {t: w}) : t('hpUsed0'); }
  function note(kind, why, g) { NOTE = {kind: kind, why: why || '', go: g || null, at: Date.now()}; if (kind !== 'back') HUSH = Date.now(); paint(); }
  function clock(sec) { return Math.floor(sec / 60) + ':' + String(sec % 60).padStart(2, '0'); }
  /* where one tap stands, in one sentence. s: ask_state's answer; ago: seconds since it came. -> {say, sub, stuck} */
  function sayOf(s, ago, lost) {
    if (lost) return {say: t('hpNet'), sub: '', stuck: false};
    if (!s) return {say: t('txBusy'), sub: '', stuck: false};
    if (s.state === 'working') return {say: t('hpWork'), sub: s.note || '', stuck: false};
    /* 31 Dec 2026 (Emmanuel: "it's just lying ... the app never sends anything to [the assistant] if it's not done manually by the human"): until it
       really took it, the line says that it does not know, and has the steps ready at once. Nothing is "waited for" that nobody sent. */
    return {say: t(COPIED && Date.now() - COPIED < 600000 ? 'hpSent' : 'hpNo'), sub: '', stuck: true};
  }
  /* many texts for the camera have their own page and the camera's own button (studio/pack.js): no second line about the same thing */
  function open1() { return JOBS.filter(function (j) { return !own1(j.kind); }); }
  function lead() { var l = open1(); return l.filter(function (j) { return j.s && j.s.state === 'working'; })[0] || l[0] || null; }
  function bar() { var b = D.getElementById('shBar'); if (!b) { b = D.createElement('section'); b.id = 'shBar'; b.className = 'sh-bar'; b.setAttribute('role', 'status'); b.setAttribute('aria-live', 'polite'); b.hidden = true; b.addEventListener('click', tap); D.body.appendChild(b); } return b; }
  var X = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M7 7l10 10M17 7L7 17"/></svg>';
  var DOWN = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9.500l6 6 6-6"/></svg>', BIG = false;
  function xBtn(k, w, i) { return '<button type="button" class="sh-x" data-sh="' + k + '" aria-label="' + esc(t(w)) + '">' + i + '</button>'; }
  function row(title, line, sub, end, spin) {
    return '<div class="sh-r">' + (spin ? '<span class="st-spin sh-spin" aria-hidden="true"></span>' : '') + '<div class="sh-t"><b>' + esc(title) + '</b><span>' + esc(line) + '</span>' + (sub ? '<small>' + esc(sub) + '</small>' : '') + '</div>' + end + '</div>';
  }
  function wakeBtn() {
    var h = H(), url = WAKE.url, off = !url;
    return '<a class="sh-go" data-sh="wake"' + (off || !h.open ? ' role="button" aria-disabled="' + off + '"' : ' href="' + esc(h.open) + '" target="_blank" rel="noopener"') + '>' + esc(t(COPIED && Date.now() - COPIED < 600000 ? 'hpWoken' : 'hpCopy')) + '</a>';
  }
  function html() {
    var j = lead();
    if (j) {
      var x = sayOf(j.s, j.at ? Math.round((Date.now() - j.at) / 1000) : 0, j.lost), all = open1().length, more = all > 1 ? ' · ' + t('hpMore', {i: all - 1}) : '';
      if (x.stuck) wakeUrl(); var did = COPIED && Date.now() - COPIED < 600000, big = x.stuck && BIG;
      /* it needs a nudge: one slim line with a button first, the three steps when it is tapped, and it can be made small again. Before, the
         whole card came up by itself and lay over the page the person was on (Emmanuel, 30 Dec 2026) */
      var end = !x.stuck ? '<em class="sh-c" aria-hidden="true">' + clock(Math.round((Date.now() - j.t0) / 1000)) + '</em>' + xBtn('stop', 'hpStop', X) : big ? xBtn('fold', 'hpFold', DOWN) : '<button type="button" class="sh-how" data-sh="how">' + esc(t('hpHow')) + '</button>' + xBtn('stop', 'hpStop', X);
      return {stuck: x.stuck, h: row((j.s && j.s.title || t('hpName')) + more, x.say, x.sub, end, !x.stuck) + (big ? '<ol class="sh-st">' + ['hpS1', 'hpS2', 'hpS3'].map(function (k, i) { return '<li' + (did && !i ? ' class="is-ok"' : '') + '><i aria-hidden="true">' + (did && !i ? '✓' : i + 1) + '</i><span>' + esc(t(k)) + '</span></li>'; }).join('') + '</ol>' + wakeBtn() + '<button type="button" class="sh-off" data-sh="stop">' + esc(t('hpStop')) + '</button>' : '')};
    }
    if (!NOTE) return null;
    var shut = '<button type="button" class="sh-x" data-sh="shut" aria-label="' + esc(t('hpShut')) + '">' + X + '</button>';
    if (NOTE.kind === 'off') return {h: row(t('hpOff'), t('hpOffS'), '', shut) + '<button type="button" class="sh-go" data-sh="join">' + esc(t('hoAdd')) + '</button>'};
    if (NOTE.kind === 'used' || NOTE.kind === 'busy') return {h: row(t(NOTE.kind === 'used' ? 'hpUsed' : 'hpBusy'), NOTE.kind === 'used' ? used() : t('hpBusyS'), '', shut) + '<button type="button" class="sh-go" data-sh="join">' + esc(t('hoAdd')) + '</button>'};
    if (NOTE.kind === 'back') return {h: row(NOTE.why || t('hpName'), t(NOTE.go ? 'hpReady' : 'hpBack'), '', shut) + (NOTE.go ? '<button type="button" class="sh-go" data-sh="show">' + esc(t('hpShow')) + '</button>' : '')};
    var w = NOTE.why; return {h: row(t('hpFail'), !w || w === 'silent' || w === 'old' ? t('hpSilent') : w, t('hpAgain'), shut)};
  }
  /* over the camera there is no line at all (Emmanuel, 30 Dec 2026, a photo of it lying on his hook): the camera's own button says that
     texts are on their way (studio/cam.js), and the line is back on the next page. A page over the camera has it at the bottom. */
  function place(b) {
    var P = W.StudioPages, t = P && P.top ? P.top() : null, c = t ? (t.id === 'ccamPage' || t.id === 'spRec' ? t : null) : D.documentElement.classList.contains('st-camone') ? D.getElementById('cam') : null, on = !!c;
    b.classList.toggle('is-cam', on); return on;
  }
  /* what is on its way, for the report on the front page: {title, say} (the words of the line below) */
  function listed() { return JOBS.map(function (j) { return {id: j.id, title: j.s && j.s.title || t('hpName'), say: sayOf(j.s, 0, j.lost).say}; }); }
  var TOLD = '[]'; function told() { var k = JSON.stringify(listed()); if (k !== TOLD) { TOLD = k; try { W.dispatchEvent(new Event('studio-asks')); } catch (e) { } } }
  function paint() {
    told(); beat(); if (!D.body) return; var x = core() ? html() : null, b = D.getElementById('shBar'); if (!x && !b) return; b = bar();
    var h = x ? x.h : ''; if (b.__h !== h) { var a = b.contains(D.activeElement) && D.activeElement.getAttribute('data-sh'); b.innerHTML = h; b.__h = h; if (a) { var f = b.querySelector('[data-sh="' + a + '"]'); if (f) try { f.focus({preventScroll: true}); } catch (e) { } } }
    var cam = !!x && place(b); b.hidden = !x || cam; b.classList.toggle('is-stuck', !!(x && x.stuck)); D.documentElement.classList.toggle('sh-on', !!x && !cam);
    D.documentElement.style.setProperty('--sh-h', x && !cam ? b.offsetHeight + 'px' : '0px');
  }
  function tock() { var c = bar().querySelector('.sh-c'), j = lead(); if (place(bar()) !== !!bar().hidden) paint(); if (c && j) c.textContent = clock(Math.round((Date.now() - j.t0) / 1000)); if (Date.now() % 5000 < 1000 || (j && j.s && j.s.state === 'queued')) { var h = html(); if (h && h.h !== bar().__h) paint(); } }
  /* the sentence that wakes it needs an address: fetched before the tap, so Copy works inside the tap */
  function wakeUrl() {
    var CN = W.StudioConnect; if (!CN || WAKE.ask || (WAKE.url && Date.now() - WAKE.at < 3600e3)) return WAKE.ask;
    return WAKE.ask = CN.call({action: 'pass_open'}).then(function (r) { WAKE.ask = null; if (r && r.url) { WAKE.url = r.url; WAKE.at = Date.now(); paint(); } }, function () { setTimeout(function () { WAKE.ask = null; }, 15000); });
  }
  function tap(e) {
    var b = e.target.closest ? e.target.closest('[data-sh]') : null; if (!b) return; var k = b.getAttribute('data-sh'), j = lead();
    if (k === 'stop') return j && j.stop ? j.stop() : j && gone(j);
    if (k === 'how' || k === 'fold') { BIG = k === 'how'; return paint(); }
    if (k === 'shut') { NOTE = null; return paint(); }
    if (k === 'show') { var g = NOTE && NOTE.go; NOTE = null; paint(); return g && show(g); }
    if (k === 'join') { NOTE = null; paint(); return connect(null, true); }
    if (k === 'wake') {
      if (!WAKE.url) return e.preventDefault(); COPIED = Date.now();
      if (W.STUDIO && W.STUDIO.copy) W.STUDIO.copy(core().wakeSay(lang(), WAKE.url));
      if (W.StudioHandoff && W.StudioHandoff.app) W.StudioHandoff.app(e); setTimeout(paint, 50);
    }
  }

  /* ---------- the person is here: their assistant stays on the line while the Studio is open ---------- */
  function mine() { var m = W.StudioMember && W.StudioMember.state ? W.StudioMember.state() : null; return !!m && !!m.signed && (m.member === true || m.owner === true); }
  function hello(now) {
    clearTimeout(lineT); if (D.hidden) return; var CN = W.StudioConnect;
    if (!CN || !mine()) { lineT = setTimeout(hello, 4000); return; }
    CN.call({action: 'line', open: true}).then(function (r) { api.line = r && r.line || null; try { W.dispatchEvent(new Event('studio-line')); } catch (e) { } }, function () { });
    lineT = setTimeout(hello, 4 * 60000);
  }
  /* what was on its way when the app was closed: it goes on by itself; the line says when it is there */
  function resume() {
    var o = kept(), CN = W.StudioConnect; if (!CN || !mine()) { if (Object.keys(o).length) setTimeout(resume, 1500); return; }
    Object.keys(o).slice(-5).forEach(function (k) {
      if (JOBS.some(function (j) { return j.id === o[k].id; }) || (o[k].go && own1(o[k].go.k))) return;   /* studio/pack.js and find.js ask for their own */
      CN.call({action: 'ask_state', ask: o[k].id, seen: '', wait: 0}).then(function (s) {
        if (s.state === 'none' || s.state === 'stopped' || s.state === 'failed') return forget({key: k});
        if (JOBS.some(function (j) { return j.id === o[k].id; })) return;
        /* said once: the next time the app opens it does not come again (the result stays there for the same button) */
        if (s.state === 'done') { var q = kept(); if (!q[k] || q[k].told) return; q[k].told = 1; keep(q); return note('back', s.title, q[k].go); }
        var j = {key: k, id: o[k].id, t0: o[k].at, s: s, at: Date.now(), off: false, shown: true}; j.stop = function () { j.off = true; cancel(j); gone(j); }; add(j);
        watch(j, function () { j.off = true; gone(j); if (j.s && j.s.state === 'done') { var q = kept(), g = (q[k] || {}).go; if (q[k]) { q[k].told = 1; keep(q); } note('back', j.s.title, g); } else if (j.s && j.s.state === 'failed') { forget(j); note('fail', j.s.why); } });
      }, function () { });
    });
  }

  W.fetch = function (u, init) {
    var url = typeof u === 'string' ? u : u && u.url || '', m = init && typeof init.body === 'string' ? RX.exec(url) : null, b = null;
    if (m) try { b = JSON.parse(init.body); } catch (e) { b = null; }
    if (!b || !wants(m[1], b)) return F0(u, init);
    return go(u, init, m[1], b);
  };
  var api = W.StudioHelper = {
    line: null, connect: function () { return connect(null, true); },
    /* another file already knows the name of its tap (a run of texts that was going on when the app was closed): `then` runs when it moved on */
    follow: function (id, then) { var j = JOBS.filter(function (x) { return x.id === id; })[0]; if (j) return j; j = {key: 'run:' + id, id: id, t0: Date.now(), s: null, off: false, shown: true}; j.stop = function () { j.off = true; cancel(j); gone(j); then('stopped'); }; add(j); watch(j, function () { j.off = true; gone(j); then(j.s && j.s.state); }); return j; },
    drop: function (id) { JOBS.filter(function (x) { return x.id === id; }).forEach(function (j) { j.off = true; gone(j); }); },
    /* the queue of a creator's videos rests until the app's own AI has room again (tx: wait {kind: reset|retry, until}) */
    pause: function (w) { var ms = w && w.until ? Date.parse(w.until) : 0; if (!ms || ms < Date.now() || !/^(reset|retry)$/.test(w.kind)) return ''; var d = new Date(ms); return t('hpPause', {t: ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2)}); },
    /* the address where this person's jobs wait, '' when there is none (studio/pack.js copies it with the job) */
    calm: function () { NOTE = null; paint(); },   /* a page that says it itself */
    pass: function () { return Promise.resolve(wakeUrl()).then(function () { return WAKE.url || ''; }); },
    why: whyOf, word: function (k, o) { return t(k, o); },
    /* the line at the bottom says what happened: the caller's own "that did not work" right after it would say it twice (studio/index.html toast) */
    hushed: function () { return Date.now() - HUSH < 600; },
    running: function () { return JOBS.length; }, list: listed, wants: wants, _say: sayOf, _print: print
  };
  setTimeout(function () { hello(); resume(); }, 1500);
})();
