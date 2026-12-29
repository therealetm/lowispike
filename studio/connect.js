/* studio/connect.js (27 Dec 2026, evening): the page "Connect your AI" (Studio > You > AI, the row after "Make a video (AI)").
   Emmanuel, 27 Dec 2026: "so that it was really a creator OS, which it can connect to [any AI] ... I want to do that too."
   A creator gives their own AI assistant a private link to this Studio. The assistant reads their swipe file, writes scripts in
   their voice and queues videos here; it cannot spend credits or post, and every video is made here with a tap.
   The page, top to bottom: one sentence what it is; what the assistant can and cannot do; "Make my link"; then the link ONCE
   with Copy and the line that it is a password; three steps for any assistant and two things to say to it; when a link is on:
   since when, last used, "New link" and "Switch off" (each asks for a second tap: nothing here is a pop-up).
   The link lives in this page's memory only: it is never written to the phone, and closing the page forgets it. The server keeps
   only its hash (supabase/functions/studio-mcp), so nobody can show it a second time.
   Words, link shape and the draft a queued script becomes: studio/connect-core.js. Style: studio/connect.css.
   For the video maker: StudioConnect.pull() -> Promise of the waiting scripts as drafts it can keep (connect-core fromQueue, each
   with `queue`: {id, title, caption, lang, at, from}); never rejects (nothing waiting, signed out, no member, no network: []).
   StudioConnect.done(id | draft) -> Promise<boolean>: that script was taken and waits no longer.
   Nothing here opens by itself: the page opens from its row, and it asks the server only while it is open. */
(function () {
  'use strict';
  var W = window, D = document, S = W.STUDIO, C = W.StudioConnectCore, P = W.StudioPages;
  if (!S || !C || !P || W.StudioConnect) return;
  var L = C.langOf(S.L), esc = S.esc, PID = 'connect';
  var ST = null, againT = 0, sureT = 0, copyT = 0;
  function t(k, o) { return C.t(k, L, o); }
  var ICON = '<path d="M10 14a4 4 0 0 0 5.66 0l3-3a4 4 0 0 0-5.66-5.66l-1 1"/><path d="M14 10a4 4 0 0 0-5.66 0l-3 3a4 4 0 0 0 5.66 5.66l1-1"/>';
  var SVG = 'viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"';
  var YES = '<svg class="cx-mark" ' + SVG + '><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>', NO = '<svg class="cx-mark" ' + SVG + '><path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/></svg>';
  var SPIN = '<span class="st-spin cx-spin" aria-hidden="true"></span>';

  /* ---------- the server (the signed-in person's session, as studio/ai-media.js) ---------- */
  function call(body) {
    var sb = S.sb && S.sb(); if (!sb) return Promise.reject(new Error('sign_in'));
    return sb.auth.getSession().then(function (r) {
      var s = r && r.data && r.data.session; if (!s) throw new Error('sign_in');
      return fetch(S.SBURL + '/functions/v1/' + C.FN, {method: 'POST', cache: 'no-store', headers: {'Content-Type': 'application/json', Authorization: 'Bearer ' + s.access_token, apikey: S.PUBKEY}, body: JSON.stringify(body)});
    }).then(function (r) {
      if (r.status === 404) throw new Error('not_yet');   /* the server part is not there yet */
      return r.json().then(function (j) { if (!r.ok) throw new Error(j && j.error || 'fail'); return j; }, function () { throw new Error('fail'); });
    });
  }
  function gate(e) { var m = String(e && e.message || ''); if ((m === 'members_only' || m === 'sign_in') && W.StudioMember) { W.StudioMember.sheet('ai'); return true; } return false; }
  /* known to be signed out or no member (the owner always passes); unknown counts as allowed: the server decides */
  function shut() {
    if (S.owner && S.owner()) return false;
    var m = W.StudioMember && W.StudioMember.state ? W.StudioMember.state() : null;
    return !!m && (!m.signed || m.member === false);
  }

  /* ---------- the swipe file on this phone against the copy the assistant reads ---------- */
  function local() { try { return W.StudioAcc && W.StudioAcc.swipe ? W.StudioAcc.swipe().length : 0; } catch (e) { return 0; } }
  function profile() { try { var a = W.StudioAcc && W.StudioAcc.cur && W.StudioAcc.cur(); return !!(a && (a.about || a.bio || a.handle)); } catch (e) { return false; } }
  function behind() { return !!ST && ST.on && local() > (ST.own || 0); }
  /* the copy in the cloud lacks something of the person's own: videos they saved, or the whole account (name, voice) */
  function needs() { return !!ST && ST.load === 'ok' && (local() > (ST.own || 0) || (!ST.backed && profile())); }
  /* the existing upload (studio/accounts.js save), only then */
  function backup() { if (!needs() || !W.StudioAcc || !W.StudioAcc.save) return false; try { W.StudioAcc.save(); } catch (e) { return false; } return true; }

  /* ---------- the page ---------- */
  function when(v, time) {
    var d = new Date(v); if (!v || isNaN(d)) return '';
    try { return time ? d.toLocaleString(L, {day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit'}) : d.toLocaleDateString(L, {day: 'numeric', month: 'short', year: 'numeric'}); } catch (e) { return d.toISOString().slice(0, time ? 16 : 10).replace('T', ' '); }
  }
  function count(k, n) { return n === 1 ? t(k + '1') : t(k, {n: n}); }
  function list(items, mark) { return '<ul class="cx-ul">' + items.map(function (k) { return '<li>' + mark + '<span>' + esc(t(k)) + '</span></li>'; }).join('') + '</ul>'; }
  function canHTML() {
    return '<section class="ld-card cx-card cx-can"><h2 class="cx-h">' + esc(t('canT')) + '</h2>' + list(['can1', 'can2', 'can3', 'can4'], YES) + '</section>' +
      '<section class="ld-card cx-card cx-cant"><h2 class="cx-h">' + esc(t('cantT')) + '</h2>' + list(['cant1', 'cant2'], NO) + '<p class="cx-mine">' + esc(t('mine')) + '</p></section>';
  }
  function howHTML() {
    return '<h2 class="ld-label">' + esc(t('howT')) + '</h2><ol class="cx-ol">' + ['how1', 'how2', 'how3'].map(function (k) { return '<li><span>' + esc(t(k)) + '</span></li>'; }).join('') + '</ol>' +
      '<h2 class="ld-label">' + esc(t('sayT')) + '</h2><div class="cx-says">' + ['say1', 'say2'].map(function (k) { return '<p class="cx-say">' + esc(t(k)) + '</p>'; }).join('') + '</div>';
  }
  function btn(k, label, cls, o) { o = o || {}; return '<button type="button" class="ld-btn ' + cls + '" data-cx="' + k + '"' + (o.off ? ' disabled' : '') + '>' + (o.busy ? SPIN : '') + '<span>' + esc(label) + '</span></button>'; }
  function msg() { return '<p class="cx-msg" role="status">' + esc(ST.msg || '') + '</p>'; }
  function html() {
    var lead = '<p class="cx-lead">' + esc(t('lead')) + '</p>';
    if (ST.load === 'busy') return lead + '<p class="cx-wait">' + SPIN + '<span>' + esc(t('checking')) + '</span></p>' + canHTML();
    if (ST.load === 'fail') return lead + '<p class="cx-msg is-on" role="status">' + esc(t('noCheck')) + '</p>' + btn('retry', t('retry'), 'ld-btn--glass ld-btn--block') + canHTML();
    if (ST.load === 'not_yet') return lead + '<p class="cx-msg is-on" role="status">' + esc(t('notYet')) + '</p>' + canHTML();
    if (!ST.on) return lead + oauthHTML() + canHTML() + jobsHTML() + '<h2 class="ld-label">' + esc(t('legacyT')) + '</h2><p class="cx-note">' + esc(t('legacyNote')) + '</p><div class="cx-foot">' + msg() + btn('make', t(ST.busy === 'new' ? 'making' : 'make'), 'ld-btn--glass ld-btn--block', {off: !!ST.busy, busy: ST.busy === 'new'}) + '</div>';
    /* a link is on. Just made: the link first (this one time), then how to add it, then its state. Later: its state first. */
    var used = ST.used ? t('used', {d: when(ST.used, true)}) : t('never');
    var state = '<p class="cx-on"><i class="cx-dot" aria-hidden="true"></i><span>' + esc(t('on', {d: when(ST.since)})) + ' · ' + esc(used) + '</span></p>' +
      (ST.url ? '' : '<p class="cx-note">' + esc(t('hidden')) + '</p>') + '<p class="cx-note">' + esc(ST.saved ? count('sees', ST.saved) : t('sees0')) + '</p>' +
      (behind() ? '<p class="cx-note cx-warn">' + esc(t('onlyPhone')) + (ST.backing === 'now' ? ' ' + esc(t('backing')) : '') + '</p>' : '') +
      (ST.waiting > 0 ? '<p class="cx-note cx-ready">' + esc(count('waiting', ST.waiting)) + '</p>' : '') + (ST.msgAt === 'copy' ? '' : msg()) +
      '<div class="cx-acts">' + btn('again', t('addLink'), 'ld-btn--glass' + (ST.sure === 'again' ? ' is-sure' : ''), {off: !!ST.busy, busy: ST.busy === 'new'}) +
      btn('off', t(ST.sure === 'off' ? 'offSure' : 'off'), 'ld-btn--danger' + (ST.sure === 'off' ? ' is-sure' : ''), {off: !!ST.busy, busy: ST.busy === 'off'}) + '</div>';
    if (!ST.url) return lead + oauthHTML() + jobsHTML() + canHTML() + '<h2 class="ld-label">' + esc(t('legacyT')) + '</h2><p class="cx-note">' + esc(t('legacyNote')) + '</p><section class="cx-state">' + state + linksHTML() + '</section>';
    return lead + oauthHTML() + '<h2 class="ld-label">' + esc(t('legacyT')) + '</h2><p class="cx-note">' + esc(t('legacyNote')) + '</p><h2 class="ld-label">' + esc(t('linkT')) + '</h2><p class="cx-url" tabindex="0" aria-label="' + esc(t('linkA')) + '">' + esc(ST.url) + '</p>' +
      btn('copy', t(ST.copied ? 'copied' : 'copy'), 'ld-btn--primary ld-btn--block cx-copy') + '<p class="cx-once">' + esc(t('once')) + '</p>' + (ST.msgAt === 'copy' ? msg() : '') +
      '<section class="cx-state cx-state--low">' + state + '</section>' + canHTML();
  }

  function jobsHTML() {
    if (!ST.jobs || !ST.jobs.length) return '';
    return '<h2 class="ld-label">' + esc(t('readyT')) + '</h2>' + ST.jobs.map(function (j) {
      var media = (j.files || []).map(function (f) {
        if (!f.url) return '';
        return f.kind === 'video' ? '<video class="cx-vid" src="' + esc(f.url) + '" playsinline controls preload="metadata"></video>'
          : '<img class="cx-img" alt="" src="' + esc(f.url) + '">';
      }).join('');
      var dl = (j.files || []).filter(function (f) { return f.url; }).map(function (f, i) {
        return '<a class="ld-btn ld-btn--glass" href="' + esc(f.url) + '" download="' + esc(f.name || ('file-' + (i + 1))) + '">' + esc(t('download')) + ' ' + (i + 1) + '</a>'; }).join('');
      return '<section class="ld-card cx-card"><p class="cx-note"><b>' + esc(j.title || j.kind) + '</b> · ' + esc(j.state === 'ready' ? t('readyT') : t('queuedT')) + '</p>' + media +
        '<div class="cx-acts">' + dl +
        (j.state === 'ready' ? '<button type="button" class="ld-btn ld-btn--primary" data-cx="post" data-id="' + esc(j.id) + '"><span>' + esc(t('postTap')) + '</span></button>' : '') +
        '<button type="button" class="ld-btn ld-btn--danger" data-cx="jobdel" data-id="' + esc(j.id) + '"><span>' + esc(t('del')) + '</span></button></div></section>';
    }).join('');
  }
  function linksHTML() {
    if (!ST.links || ST.links.length < 2) return '<p class="cx-note">' + esc(t('permanent')) + '</p>';
    return '<p class="cx-note">' + esc(t('permanent')) + '</p>' + ST.links.map(function (l) {
      return '<p class="cx-note"><b>' + esc(l.name || '') + '</b> · ' + esc(t('on', {d: when(l.since)})) +
        ' <button type="button" class="pill" data-cx="offid" data-id="' + esc(l.id) + '">' + esc(t('off')) + '</button></p>'; }).join('');
  }
  function body() { var el = P.get(PID); return el ? el.querySelector('.st-pg-b') : null; }
  function paint(keep) {
    var b = body(); if (!b || !ST) return;
    var act = D.activeElement && b.contains(D.activeElement) ? D.activeElement.getAttribute('data-cx') : '';
    b.innerHTML = html(); b.setAttribute('data-state', ST.load !== 'ok' ? ST.load : !ST.on ? 'off' : ST.url ? 'new' : 'on');
    if (keep && act) { var f = b.querySelector('[data-cx="' + act + '"]'); if (f) try { f.focus({preventScroll: true}); } catch (e) { } }
  }
  function apply(j) {
    ST.load = 'ok'; ST.on = j.on === true; ST.since = j.since || ''; ST.used = j.used || ''; ST.waiting = Math.max(0, Math.round(+j.waiting || 0));
    ST.links = Array.isArray(j.links) ? j.links : []; ST.saved = Math.max(0, Math.round(+j.saved || 0)); ST.own = Math.max(0, Math.round(+j.own || 0)); ST.backed = j.backed === true;
    if (typeof j.url === 'string' && C.doorOf(j.url.replace(/^https?:\/\/[^/]+/, '')).door === 'link') ST.url = j.url;
    if (!ST.on) ST.url = '';
  }
  function load() {
    if (shut()) { ST.load = 'ok'; ST.on = false; return paint(); }      /* signed out or no member: the page explains, the button leads to the sheet */
    ST.load = 'busy'; paint();
    var me = ST;
    call({action: 'link_state'}).then(function (j) { if (ST !== me) return; apply(j); paint(); later(); loadJobs(); loadGrants(); }, function (e) {
      if (ST !== me) return; var m = String(e && e.message || '');
      if (m === 'members_only' || m === 'sign_in') { ST.load = 'ok'; ST.on = false; } else ST.load = m === 'not_yet' ? 'not_yet' : 'fail';
      paint();
    });
  }
  /* the copy in the cloud is behind this phone: save it the existing way and look once more */
  function later() {
    clearTimeout(againT); if (!ST.on || ST.backing === 'done' || !needs()) return;
    if (ST.sent) ST.sent = false; else if (!backup()) return;      /* "Make my link" has just sent it */
    var me = ST; ST.backing = 'now'; paint(true);
    againT = setTimeout(function () { if (ST !== me) return; call({action: 'link_state'}).then(function (j) { if (ST !== me) return; var url = ST.url; apply(j); ST.url = ST.on ? url : ''; ST.backing = 'done'; paint(true); }, function () { if (ST !== me) return; ST.backing = 'done'; paint(true); }); }, 4000);
  }
  function make() {
    if (!ST || ST.busy) return; if (shut()) { if (W.StudioMember) W.StudioMember.sheet('ai'); return; }
    var me = ST, wait = (ST.sent = backup()) ? 1200 : 0;      /* the swipe file goes up first, so the assistant finds it */
    ST.busy = 'new'; ST.sure = ''; ST.msg = ''; ST.msgAt = ''; ST.copied = false; paint(true);
    setTimeout(function () {
      call({action: 'link_new'}).then(function (j) { if (ST !== me) return; ST.busy = ''; ST.backing = ''; apply(j); paint(); later(); var u = body() && body().querySelector('.cx-url'); if (u) try { u.focus({preventScroll: true}); } catch (e) { } },
        function (e) { if (ST !== me) return; ST.busy = ''; var m = String(e && e.message || ''); if (!gate(e)) ST.msg = t(m === 'limit' ? 'limit' : m === 'not_yet' ? 'notYet' : 'fail'); paint(true); });
    }, wait);
  }
  function off() {
    if (!ST || ST.busy) return; var me = ST; ST.busy = 'off'; ST.sure = ''; ST.msg = ''; ST.msgAt = ''; paint(true);
    call({action: 'link_off'}).then(function () { if (ST !== me) return; ST.busy = ''; ST.on = false; ST.url = ''; ST.msg = t('offDone'); paint(); },
      function (e) { if (ST !== me) return; ST.busy = ''; if (!gate(e)) ST.msg = t('fail'); paint(true); });
  }
  /* "New link" and "Switch off" end a link that may be in use: the first tap asks in the button itself (it stays where it is), the second does it */
  function sure(k, go) {
    if (ST.sure === k) { if (Date.now() - ST.sureAt < 400) return; clearTimeout(sureT); return go(); }      /* a double tap is one tap */
    ST.sure = k; ST.sureAt = Date.now(); ST.msg = ''; ST.msgAt = ''; paint(true); clearTimeout(sureT);
    var me = ST; sureT = setTimeout(function () { if (ST === me && ST.sure === k) { ST.sure = ''; paint(true); } }, 5000);
  }
  function copy() {
    if (!ST || !ST.url) return; var me = ST;
    S.copy(ST.url).then(function (ok) {
      if (ST !== me) return; ST.copied = !!ok; ST.msg = ok ? '' : t('copyNo'); ST.msgAt = ok ? '' : 'copy'; paint(true); clearTimeout(copyT);
      if (ok) copyT = setTimeout(function () { if (ST === me && ST.copied) { ST.copied = false; paint(true); } }, 2200);
    });
  }
  function tap(e) {
    var b = e.target.closest ? e.target.closest('[data-cx]') : null; if (!b || !ST || b.disabled) return;
    var k = b.getAttribute('data-cx');
    if (k === 'make') return make();
    if (k === 'retry') return load();
    if (k === 'copy') return copy();
    if (k === 'copyaddr') { var me2 = ST; return S.copy(C.mcpUrl(S.SBURL)).then(function (ok) { if (ST === me2) { ST.copiedAddr = !!ok; paint(true); } }); }
    if (k === 'revoke') return grantsCall('DELETE', b.dataset.id).then(function () { if (ST) ST.msg = t('revoked'); loadGrants(); }, function () { if (ST) { ST.msg = t('fail'); paint(true); } });
    if (k === 'again') return make();
    if (k === 'offid') return call({action: 'link_off', id: b.dataset.id}).then(load, function () { ST.msg = t('fail'); paint(true); });
    if (k === 'jobdel') return call({action: 'job_delete', id: b.dataset.id}).then(loadJobs, function () { ST.msg = t('fail'); paint(true); });
    if (k === 'post') {
      var j = (ST.jobs || []).filter(function (x) { return x.id === b.dataset.id; })[0];
      var f = j && (j.files || []).filter(function (x) { return x.kind === 'video' && x.url; })[0] || j && (j.files || [])[0];
      var donePost = function () { return call({action: 'job_posted', id: b.dataset.id}).then(loadJobs); };
      if (f && navigator.share) return fetch(f.url).then(function (r) { return r.blob(); }).then(function (bl) {
        var file = new File([bl], f.name || 'lowispike.mp4', {type: bl.type});
        return navigator.canShare && navigator.canShare({files: [file]}) ? navigator.share({files: [file], title: j.title || ''}) : navigator.share({title: j.title || '', url: f.url});
      }).then(donePost, function () { /* user cancelled share: not posted */ });
      return donePost();
    }
    if (k === 'off') return sure('off', off);
  }
  function open() {
    ST = {jobs: [], links: [], grants: null, load: 'busy', on: false, since: '', used: '', waiting: 0, saved: 0, own: 0, backed: false, url: '', busy: '', sure: '', sureAt: 0, msg: '', msgAt: '', copied: false, backing: '', sent: false};
    P.push(PID, {title: t('rowT'), html: '', cls: 'cx-page', onClose: function () { clearTimeout(againT); clearTimeout(sureT); clearTimeout(copyT); ST = null; },   /* leaving forgets the link */
      render: function (b) { b.addEventListener('click', tap); }});
    load();
  }


  /* OAuth assistants approved (Supabase Auth grants); best effort, page still explains without it. */
  function grantsCall(method, clientId) {
    var sb = S.sb && S.sb(); if (!sb) return Promise.reject(new Error('sign_in'));
    if (sb.auth.oauth && sb.auth.oauth.listGrants && method === 'GET') return sb.auth.oauth.listGrants().then(function (r) { if (r.error) throw r.error; return r.data; });
    if (sb.auth.oauth && sb.auth.oauth.revokeGrant && method === 'DELETE') return sb.auth.oauth.revokeGrant({clientId: clientId}).then(function (r) { if (r.error) throw r.error; return r.data; });
    return sb.auth.getSession().then(function (r) {
      var s = r && r.data && r.data.session; if (!s) throw new Error('sign_in');
      return fetch(S.SBURL + '/auth/v1/user/oauth/grants' + (clientId ? '?client_id=' + encodeURIComponent(clientId) : ''),
        {method: method, cache: 'no-store', headers: {apikey: S.PUBKEY, Authorization: 'Bearer ' + s.access_token, 'Content-Type': 'application/json'},
         body: method === 'DELETE' ? JSON.stringify({client_id: clientId}) : undefined});
    }).then(function (r) { if (!r.ok) throw new Error('fail'); return r.json().catch(function () { return []; }); });
  }
  function loadGrants() {
    grantsCall('GET').then(function (g) { if (ST) { ST.grants = Array.isArray(g) ? g : (g && g.grants) || []; paint(true); } },
      function () { if (ST) { ST.grants = []; paint(true); } });
  }
  function oauthHTML() {
    var url = C.mcpUrl(S.SBURL), grants = '';
    if (Array.isArray(ST.grants)) {
      grants = '<h2 class="ld-label">' + esc(t('grantsT')) + '</h2>' + (ST.grants.length ? ST.grants.map(function (g) {
        var c = g.client || {}, id = c.id || g.client_id || '';
        return '<p class="cx-note"><b>' + esc(c.name || 'Assistant') + '</b>' +
          (id ? ' <button type="button" class="pill" data-cx="revoke" data-id="' + esc(id) + '">' + esc(t('revoke')) + '</button>' : '') + '</p>';
      }).join('') : '<p class="cx-note">' + esc(t('grantsNone')) + '</p>');
    }
    return '<h2 class="ld-label cx-first">' + esc(t('oauthT')) + '</h2><p class="cx-url" tabindex="0">' + esc(url) + '</p>' +
      btn('copyaddr', t(ST.copiedAddr ? 'copied' : 'copy'), 'ld-btn--primary ld-btn--block cx-copy') +
      '<p class="cx-note">' + esc(t('oauthNote')) + '</p>' + howHTML() + grants;
  }
  function loadJobs() {
    return call({action: 'jobs_pull'}).then(function (j) { if (ST) { ST.jobs = Array.isArray(j.jobs) ? j.jobs : []; paint(true); } }, function () { });
  }
  function jobCreate(body) { return call(Object.assign({action: 'job_create'}, body || {})); }

  /* ---------- for the video maker ---------- */
  /* queue(): the waiting scripts and whether the queue could be asked at all (ok). Only when it could does the video maker let go of
     a script the assistant took back. pull(): the list alone; it never rejects. */
  function queue() {
    var RC = W.StudioRemixCore; if (!RC || shut()) return Promise.resolve({ok: false, list: []});
    return call({action: 'queue_pull'}).then(function (j) { var ok = !!(j && Array.isArray(j.rows)); return {ok: ok, list: (ok ? j.rows : []).map(function (r) { return C.fromQueue(r, RC); }).filter(Boolean)}; }, function () { return {ok: false, list: []}; });
  }
  function pull() { return queue().then(function (r) { return r.list; }); }
  function done(x) {
    var id = x && typeof x === 'object' ? (x.queue && x.queue.id) || '' : String(x || '');
    var m = /^rxq([0-9a-f]{8})([0-9a-f]{4})([0-9a-f]{4})([0-9a-f]{4})([0-9a-f]{12})$/.exec(id); if (m) id = m.slice(1).join('-');
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(id)) return Promise.resolve(false);
    return call({action: 'queue_done', id: id}).then(function (j) { return !!(j && j.ok); }, function () { return false; });
  }

  W.StudioConnect = {open: open, jobCreate: jobCreate, jobs: loadJobs, pull: pull, queue: queue, done: done, title: function () { return t('rowT'); }, sub: function () { return t('rowS'); }, icon: function () { return ICON; }};
})();
