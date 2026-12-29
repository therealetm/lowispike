/* studio/handoff.js (29 Dec 2026): "Send to Muse": one page, two taps.
   Emmanuel, 29 Dec 2026: "there needs to be something where they simply have to click on a button, send it to, and then click
   another button that opens Muse ... I don't like the whole connect. This, that. So many clicks, so many buttons."
   A room (Food video, Make a video) or the Connect page calls StudioHandoff.open({make | job | nothing}). The page then
   1. makes the job if the room gave a maker (make() -> Promise of the job's id), and asks the server for a pass: one address;
   2. shows two buttons: "Copy for Muse" (one sentence and the address) and "Open Muse" (or the phone's own Send sheet while the
      owner has not given Muse's address: connect-core HELPER);
   3. watches the job: waiting, being made, and then the finished video right here, with Save, Post it and Delete.
   No code, no "connect first", no second Yes: the tap was the Yes. Whoever holds the address reads this one job and its photos
   for a few hours and can send the video back; it can never post or spend credits (supabase/functions/studio-mcp "pass").
   Without a job (from the Connect page) the same two taps connect the assistant for good.
   Words and the sentence: studio/connect-core.js. Style: studio/connect.css (.ho-*). Nothing here opens by itself, and the page
   asks the server only while it is open and the phone shows it. */
(function () {
  'use strict';
  var W = window, D = document, S = W.STUDIO, C = W.StudioConnectCore, P = W.StudioPages, CN = W.StudioConnect;
  if (!S || !C || !P || !CN || W.StudioHandoff) return;
  var L = C.langOf(S.L), esc = S.esc, PID = 'handoff', H = C.HELPER, EVERY = 6000, LONG = 30 * 60000;
  var ST = null, pollT = 0, copyT = 0, sureT = 0;
  function t(k, o) { o = o || {}; o.n = H.name; return C.t(k, L, o); }
  var SVG = 'viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"';
  var TICK = '<svg class="ho-ic" ' + SVG + '><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>', SPIN = '<span class="st-spin ho-spin" aria-hidden="true"></span>';
  function body() { var el = P.get(PID); return el ? el.querySelector('.st-pg-b') : null; }
  function btn(k, label, cls, n, o) { o = o || {}; return '<button type="button" class="ld-btn ld-btn--block ' + cls + '" data-ho="' + k + '"' + (o.off ? ' disabled' : '') + '>' + (n ? '<b class="ho-n" aria-hidden="true">' + n + '</b>' : '') + (o.tick ? TICK : '') + '<span>' + esc(label) + '</span></button>'; }
  function canShare() { try { return typeof navigator.share === 'function'; } catch (e) { return false; } }
  function job() { return ST && ST.jobs ? ST.jobs.filter(function (j) { return j.id === ST.job; })[0] || null : null; }
  function mins(at) { var m = Math.round((Date.now() - new Date(at).getTime()) / 60000); return isFinite(m) && m >= 1 ? ' · ' + t('hoMin', {m: m}) : ''; }

  /* ---------- the page ---------- */
  function readyHTML(j) {
    var fs = (j.files || []).filter(function (f) { return f && f.url; }), v = fs.filter(function (f) { return f.kind === 'video'; })[0], first = v || fs[0];
    if (!first) return '<p class="cx-msg" role="status">' + esc(t('hoGone')) + '</p>';
    var pics = fs.filter(function (f) { return f !== v; });
    return '<p class="cx-lead ho-lead">' + esc(t('hoReady')) + '</p>' +
      (v ? '<video class="ho-vid" src="' + esc(v.url) + '" playsinline controls preload="auto"' + (ST.poster ? ' poster="' + esc(ST.poster) + '"' : '') + '></video>' : '') +
      (pics.length ? '<div class="ho-pics">' + pics.map(function (f) { return '<img alt="" src="' + esc(f.url) + '">'; }).join('') + '</div>' : '') +
      '<p class="cx-msg" id="hoMsg" role="status">' + esc(ST.msg || '') + '</p>' +
      btn('save', t(v ? 'hoSave' : 'hoSavePic'), 'ld-btn--primary') + btn('post', t('hoPost'), 'ld-btn--glass') +
      btn('del', t(ST.sure ? 'hoDelSure' : 'hoDel'), 'ld-btn--danger');
  }
  function html() {
    /* a finished video (studio/ai-shelf.js): its picture stands there while the video comes */
    if (ST.step === 'busy' && ST.ready) return '<p class="cx-lead ho-lead">' + esc(t('hoReady')) + '</p><div class="ho-vid ho-pre"' + (ST.poster ? ' style="background-image:url(&quot;' + esc(ST.poster) + '&quot;)"' : '') + '>' + SPIN + '</div>';
    if (ST.step === 'busy') return '<p class="cx-lead ho-lead">' + esc(t(ST.join ? 'hoLeadJoin' : 'hoLeadJob')) + '</p><p class="ho-state" role="status">' + SPIN + '<span>' + esc(t('hoBusy')) + '</span></p>';
    if (ST.step === 'fail') return '<p class="cx-lead ho-lead">' + esc(t(ST.join ? 'hoLeadJoin' : 'hoLeadJob')) + '</p><p class="cx-msg is-on" role="status">' + esc(ST.err) + '</p>' + btn('again', t('hoAgain'), 'ld-btn--primary');
    var j = job(), state = j ? j.state : '';
    if (state === 'ready' || state === 'posted') return readyHTML(j);
    var joined = ST.join && ST.joined, share = !H.open && canShare();
    var h = '<p class="cx-lead ho-lead">' + esc(t(ST.join ? 'hoLeadJoin' : 'hoLeadJob')) + '</p><p class="ho-sub">' + esc(t(ST.join ? 'hoSubJoin' : 'hoSub')) + '</p>';
    if (joined) return h + '<p class="ho-state is-done" role="status">' + TICK + '<span>' + esc(t('hoJoined')) + '</span></p>';
    /* two taps. With Muse's own address: 1 copy, 2 open. Without it the phone's Send sheet does both in one, and Copy stays beside it. */
    h += share ? btn('share', t('hoShare'), 'ld-btn--primary', '') + btn('copy', t(ST.copied ? 'hoCopied' : 'hoCopy2'), 'ld-btn--glass', '', {tick: ST.copied})
      : btn('copy', t(ST.copied ? 'hoCopied' : 'hoCopy'), 'ld-btn--primary', H.open ? '1' : '', {tick: ST.copied}) + (H.open ? '<a class="ld-btn ld-btn--block ld-btn--glass" data-ho="open" href="' + esc(H.open) + '" target="_blank" rel="noopener"><b class="ho-n" aria-hidden="true">2</b><span>' + esc(t('hoOpen')) + '</span></a>' : '');
    h += '<p class="cx-msg" id="hoMsg" role="status">' + esc(ST.msg || '') + '</p>' +
      '<p class="ho-then">' + esc(t(ST.join ? 'hoThenJoin' : 'hoThen')) + '</p>' +
      '<p class="ho-text" aria-label="' + esc(t('hoCopy')) + '">' + esc(ST.text) + '</p>' +
      '<p class="ho-state" role="status">' + SPIN + '<span>' + esc(t(state === 'working' ? 'hoWork' : 'hoWait')) + (j && state !== 'working' ? esc(mins(j.created_at)) : '') + '</span></p>' +
      (H.get ? '<a class="ho-get" href="' + esc(H.get) + '" target="_blank" rel="noopener">' + esc(t('hoGet')) + ' ›</a>' : '') + (H.get && H.code ? '<p class="ho-fine">' + esc(t('hoCode', {c: H.code})) + '</p>' : '') +
      '<p class="ho-fine">' + esc(t(ST.join ? 'hoFineJoin' : 'hoFine', {m: Math.max(1, Math.round((ST.minutes || C.PASS.minutes) / 60))})) + ' ' + esc(t('hoOther')) + '</p>' +
      (ST.join ? '' : '<button type="button" class="st-quiet ho-del" data-ho="del">' + esc(t(ST.sure ? 'hoDelSure' : 'hoDel')) + '</button>');
    return h;
  }
  function paint(keep) {
    var b = body(); if (!b || !ST) return;
    var act = keep && D.activeElement && b.contains(D.activeElement) ? D.activeElement.getAttribute('data-ho') : '';
    var j = job(), state = ST.step !== 'ready' ? ST.step : j && (j.state === 'ready' || j.state === 'posted') ? 'done' : ST.joined ? 'joined' : 'send';
    if (state === 'done' && b.getAttribute('data-state') === 'done' && !keep) return;      /* the video keeps playing: nothing repaints under it */
    b.innerHTML = '<div class="cx ho">' + html() + '</div>'; b.setAttribute('data-state', state);
    var h = P.get(PID), ht = h && h.querySelector('.st-pg-t'), title = t(state === 'done' || ST.ready ? 'hoDoneT' : 'hoT'); if (ht && ht.textContent !== title) { ht.textContent = title; h.setAttribute('aria-label', title); }
    if (act) { var f = b.querySelector('[data-ho="' + act + '"]'); if (f) try { f.focus({preventScroll: true}); } catch (e) { } }
  }

  /* ---------- the server ---------- */
  function gate(e) { var m = String(e && e.message || ''); if ((m === 'members_only' || m === 'sign_in') && W.StudioMember) { W.StudioMember.sheet('ai'); return true; } return false; }
  function start() {
    var me = ST; me.step = 'busy'; me.err = ''; paint();
    (me.job ? Promise.resolve(me.job) : me.make ? me.make() : Promise.resolve(''))
      .then(function (id) { me.job = String(id || ''); me.join = !me.job; return CN.call(me.job ? {action: 'pass_open', job: me.job} : {action: 'pass_open'}); })
      .then(function (j) {
        if (ST !== me) return;
        if (!j || !j.url) throw new Error('fail');
        me.minutes = j.minutes; me.text = C.passSay(L, j.url, !me.join); me.step = 'ready'; me.since = Date.now(); paint(); tick();
      }).catch(function (e) {
        if (ST !== me) return; var m = String(e && e.message || '');
        if (gate(e)) return P.close(PID);
        me.step = 'fail'; me.err = t(m === 'full' ? 'hoFull' : m === 'limit' ? 'hoLimit' : 'hoFail'); paint();
      });
  }
  /* look again while the page is open and on screen; after half an hour only when the person comes back to it */
  function tick() {
    clearTimeout(pollT); var me = ST; if (!me || me.step !== 'ready') return;
    var look = me.join ? CN.links(true).then(function (n) { if (ST !== me) return; if (me.had == null) me.had = n; else if (n > me.had) me.joined = true; })
      : CN.jobList().then(function (r) { if (ST !== me || !r.ok) return; me.jobs = r.jobs; });
    look.then(function () {
      if (ST !== me) return; var j = job(); paint(true); if (j && (j.state === 'ready' || j.state === 'posted')) keepFile();
      if (me.joined || (j && (j.state === 'ready' || j.state === 'posted')) || (!me.join && me.jobs && !j)) { if (!me.join && me.jobs && !j) { me.step = 'fail'; me.err = t('hoGone'); paint(); } return; }
      if (D.hidden || Date.now() - me.since > LONG) return;
      pollT = setTimeout(tick, EVERY);
    }, function () { if (ST === me && !D.hidden) pollT = setTimeout(tick, EVERY * 2); });
  }
  D.addEventListener('visibilitychange', function () { if (!D.hidden && ST && ST.step === 'ready') { ST.since = Date.now(); tick(); } });

  /* the person tapped a play button: it plays. Where a phone refuses that (sound without a fresh tap), its own play button stands there */
  function play() { var b = body(), v = ST && ST.ready && b && b.querySelector('video'); if (v && v.play) try { var p = v.play(); if (p && p.catch) p.catch(function () { }); } catch (e) { } }
  /* the finished file is fetched as soon as it is on the page: a phone opens its Send sheet only right after the tap, not after a download */
  function keepFile() { var me = ST, f = file(job()); if (!f || me.blob || me.getting) return; me.getting = true; CN.fileBlob(f.url).then(function (b) { me.getting = false; me.blob = b; }, function () { me.getting = false; }); }
  function fileOf(f) { return ST.blob ? Promise.resolve(ST.blob) : CN.fileBlob(f.url); }
  function asFile(b, f) { return new File([b], f.name || (f.kind === 'video' ? 'lowispike.mp4' : 'lowispike.jpg'), {type: b.type || (f.kind === 'video' ? 'video/mp4' : 'image/jpeg')}); }
  /* a phone has no download folder people know: its own sheet has "Save Video"; a computer downloads the file */
  function phone() { try { return W.matchMedia('(pointer: coarse)').matches && canShare() && !!navigator.canShare; } catch (e) { return false; } }

  /* ---------- taps ---------- */
  function say(m) { if (!ST) return; ST.msg = m; var e = D.getElementById('hoMsg'); if (e) { e.textContent = m; e.classList.toggle('is-on', !!m); } }
  function copy() {
    var me = ST; S.copy(me.text).then(function (ok) {
      if (ST !== me) return; me.copied = !!ok; me.msg = ok ? '' : t('hoCopyNo'); paint(true); clearTimeout(copyT);
      if (ok) copyT = setTimeout(function () { if (ST === me && me.copied) { me.copied = false; paint(true); } }, 4000);
    });
  }
  function share() { var me = ST; try { navigator.share({text: me.text}).then(function () { }, function (e) { if (ST === me && e && e.name !== 'AbortError') copy(); }); } catch (e) { copy(); } }
  function file(j) { var fs = (j && j.files || []).filter(function (f) { return f && f.url; }); return fs.filter(function (f) { return f.kind === 'video'; })[0] || fs[0] || null; }
  function save() {
    var f = file(job()); if (!f) return say(t('hoGone'));
    var me = ST;
    fileOf(f).then(function (b) {
      var fl = asFile(b, f); if (phone() && navigator.canShare({files: [fl]})) return navigator.share({files: [fl]}).catch(function (e) { if (e && e.name === 'AbortError') return; if (ST === me) { me.blob = b; say(t('hoTapAgain')); } });
      var a = D.createElement('a'), u = URL.createObjectURL(b); a.href = u; a.download = f.name || (f.kind === 'video' ? 'lowispike.mp4' : 'lowispike.jpg'); D.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(u); }, 60000);
    }, function () { say(t('hoGone')); });
  }
  /* posting is the person's own tap, through the phone's Send sheet; only then is the job marked as posted */
  function post() {
    var j = job(), f = file(j), me = ST; if (!f) return say(t('hoGone'));
    if (!canShare()) return save();
    fileOf(f).then(function (b) {
      me.blob = b; var fl = asFile(b, f);
      return navigator.canShare && navigator.canShare({files: [fl]}) ? navigator.share({files: [fl], title: j.title || ''}) : navigator.share({title: j.title || '', url: f.url});
    }).then(function () { if (ST === me) CN.call({action: 'job_posted', id: j.id}).then(function () { }, function () { }); }, function (e) { if (ST === me && e && e.name !== 'AbortError') say(t(e.name === 'NotAllowedError' ? 'hoTapAgain' : 'hoFail')); });
  }
  function del() {
    var me = ST; clearTimeout(sureT);
    if (!me.sure) { me.sure = true; paint(true); sureT = setTimeout(function () { if (ST === me && me.sure) { me.sure = false; paint(true); } }, 4000); return; }
    var id = me.job; P.close(PID); if (id) CN.jobDelete(id).then(function () { if (me.onGone) me.onGone(id); }, function () { });
  }
  function tap(e) {
    var b = e.target.closest ? e.target.closest('[data-ho]') : null; if (!b || !ST) return; var k = b.getAttribute('data-ho');
    if (k === 'copy') return copy();
    if (k === 'share') return share();
    if (k === 'open') { if (!ST.copied) copy(); return; }      /* the link itself opens Muse; the sentence is on the clipboard either way */
    if (k === 'again') return start();
    if (k === 'save') return save();
    if (k === 'post') return post();
    if (k === 'del') return del();
  }

  /* o: {make: function -> Promise<job id>} for a new job, {job: id} for one that waits or is ready, or nothing: connect only.
     onClose() runs when the page closes; onGone(id) after its job was deleted here. */
  function open(o) {
    o = o || {};
    ST = {step: 'busy', make: typeof o.make === 'function' ? o.make : null, job: typeof o.job === 'string' ? o.job : '', join: !o.make && !o.job, jobs: null, text: '', minutes: 0, copied: false, sure: false, msg: '', err: '', had: null, joined: false, since: 0, onGone: o.onGone || null, ready: o.ready === true, poster: typeof o.poster === 'string' ? o.poster : '', blob: null, getting: false};
    P.push(PID, {title: t(ST.ready ? 'hoDoneT' : 'hoT'), html: '', cls: 'cx-page ho-page', onClose: function () { clearTimeout(pollT); clearTimeout(copyT); clearTimeout(sureT); var v = body() && body().querySelector('video'); if (v) try { v.pause(); } catch (e) { } ST = null; if (o.onClose) try { o.onClose(); } catch (e) { } },
      render: function (b) { b.addEventListener('click', tap); }});
    if (ST.job) { var me = ST; CN.jobList().then(function (r) { if (ST !== me) return; if (r.ok) me.jobs = r.jobs; var j = job(); if (j && (j.state === 'ready' || j.state === 'posted')) { me.step = 'ready'; paint(); keepFile(); play(); } else { me.ready = false; start(); } }); paint(); }
    else start();
  }
  W.StudioHandoff = {open: open, name: function () { return H.name; }, word: t};
})();
