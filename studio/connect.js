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
  var ST = null, againT = 0, sureT = 0, copyT = 0, pollT = 0;
  /* arrived through an assistant's link (studio/connect/ hands on to ?cx=1 and the request): read it once, then tidy the address */
  var IN = (function () {
    var q, o = {}, any = false; try { q = new URLSearchParams(W.location.search); } catch (e) { return null; }
    if (q.get('cx') !== '1') return null;
    ['client_id', 'redirect_uri', 'code_challenge', 'code_challenge_method', 'response_type', 'state', 'code'].forEach(function (k) { var v = q.get(k); if (v != null && v !== '') { o[k] = v.slice(0, 2100); any = true; } });
    try { W.history.replaceState(null, '', W.location.pathname + (q.get('hub') === '1' ? '?hub=1' : '')); } catch (e) { }
    return any ? o : {};
  })();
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
      return r.json().then(function (j) { if (!r.ok) { var e = new Error(j && j.error || 'fail'); e.body = j || null; throw e; } return j; }, function () { throw new Error('fail'); });
    });
  }
  function tidy(x) { return W.StudioShelf && W.StudioShelf.tidy ? W.StudioShelf.tidy(x) : String(x || ''); }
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
  /* ---------- one Yes (29 Dec 2026): the page, top to bottom ----------
     a question when an assistant is asking ("Is this your assistant?" Yes / No); the assistants that are connected, each with
     its own Switch off; "Connect an assistant" (one sentence to copy for the assistant, then Yes here); what waits for the
     assistant; what it can and cannot do; and, folded away, the older way with a link that holds the key. */
  function btnId(k, label, cls, id, o) { o = o || {}; return '<button type="button" class="ld-btn ' + cls + '" data-cx="' + k + '" data-id="' + esc(id) + '"' + (o.off ? ' disabled' : '') + '>' + (o.busy ? SPIN : '') + '<span>' + esc(label) + '</span></button>'; }
  function signedIn() { var m = W.StudioMember && W.StudioMember.state ? W.StudioMember.state() : null; return !m || !!m.signed || !!(S.owner && S.owner()); }
  function asking() { return (ST.asks || []).filter(function (a) { return a.state === 'waiting'; }); }
  function askHTML() {
    var busy = ST.busy === 'ans';
    return asking().map(function (a) {
      var from = a.kind === 'oauth' && a.host ? '<p class="cx-note">' + esc(a.host === 'localhost' || /:$/.test(a.host) ? t('askLocal') : t('askFrom', {h: a.host})) + '</p>' : '';
      return '<section class="ld-card cx-card cx-ask"><p class="cx-ask-t">' + esc(t('askT', {n: a.name || ''})) + '</p>' + from +
        '<p class="cx-ask-q">' + esc(t('askQ')) + '</p><div class="cx-acts">' + btnId('yes', t('askYes'), 'ld-btn--primary', a.id, {off: busy, busy: busy}) + btnId('no', t('askNo'), 'ld-btn--glass', a.id, {off: busy}) + '</div>' +
        '<p class="cx-note">' + esc(t('askCare')) + '</p></section>';
    }).join('') + ((ST.asks || []).some(function (a) { return a.state === 'approved' && a.kind === 'device'; }) ? '<p class="cx-wait">' + SPIN + '<span>' + esc(t('yesWait')) + '</span></p>' : '');
  }
  function listHTML() {
    if (!ST.links || !ST.links.length) return '';
    return '<h2 class="ld-label">' + esc(t('listT')) + '</h2><ul class="cx-list">' + ST.links.map(function (l) {
      var k = 'off:' + l.id, on = ST.sure === k;
      return '<li class="cx-as"><i class="cx-dot" aria-hidden="true"></i><div class="cx-as-t"><b>' + esc(l.name || '') + '</b><span>' + esc(t('since', {d: when(l.since)})) + ' · ' + esc(l.used ? t('used', {d: when(l.used, true)}) : t('never')) + '</span></div>' +
        '<button type="button" class="pill cx-off' + (on ? ' is-sure' : '') + '" data-cx="offid" data-id="' + esc(l.id) + '">' + esc(t(on ? 'offSure' : 'off')) + '</button></li>';
    }).join('') + '</ul><p class="cx-note">' + esc(t('stays')) + '</p><p class="cx-note">' + esc(ST.saved ? count('sees', ST.saved) : t('sees0')) + '</p>' +
      (behind() ? '<p class="cx-note cx-warn">' + esc(t('onlyPhone')) + (ST.backing === 'now' ? ' ' + esc(t('backing')) : '') + '</p>' : '') +
      (ST.waiting > 0 ? '<p class="cx-note cx-ready">' + esc(count('waiting', ST.waiting)) + '</p>' : '');
  }
  function codeHTML() {
    if (!ST.codeOpen) return '<button type="button" class="cx-quiet" data-cx="havecode">' + esc(t('haveCode')) + '</button>';
    return '<div class="cx-code"><input class="cx-in" data-cx="codein" type="text" inputmode="text" autocapitalize="characters" autocomplete="off" autocorrect="off" spellcheck="false" maxlength="9" placeholder="ABCD-EFGH" aria-label="' + esc(t('codeA')) + '" value="' + esc(ST.inCode || '') + '">' +
      btn('codego', t('codeGo'), 'ld-btn--primary', {off: ST.busy === 'code', busy: ST.busy === 'code'}) + '</div>' + (ST.msgAt === 'code' ? msg() : '');
  }
  /* the sentence for the assistant: no secret in it, the code in it is good for ten minutes and is worth nothing without the Yes */
  function ticketHTML() {
    return '<section class="ld-card cx-card cx-add"><h2 class="cx-h"><i class="cx-n">1</i>' + esc(t('step1')) + '</h2><p class="cx-say cx-saytext" tabindex="0">' + esc(ST.tk.say) + '</p>' +
      btn('copysay', t(ST.copied ? 'copied' : 'copy'), 'ld-btn--primary ld-btn--block cx-copy') + (ST.msgAt === 'copy' ? msg() : '') +
      '<h2 class="cx-h cx-h2"><i class="cx-n">2</i>' + esc(t('step2')) + '</h2><p class="cx-wait">' + SPIN + '<span>' + esc(t('waitAsk')) + '</span></p>' +
      '<button type="button" class="cx-quiet" data-cx="stopadd">' + esc(t('stopAdd')) + '</button></section>';
  }
  /* somebody followed an assistant's link in a browser where they are not signed in: the code to type where they are */
  function elseHTML() {
    var code = ST.oa && ST.oa.code ? ST.oa.code : C.codeShow(ST.linkCode);
    if (!code) return '';
    return '<section class="ld-card cx-card cx-else"><h2 class="cx-h">' + esc(t('elsewhereT')) + '</h2><p class="cx-note">' + esc(t('elsewhere')) + '</p><p class="cx-bigcode" tabindex="0">' + esc(code) + '</p>' +
      (ST.oa ? '<p class="cx-wait">' + SPIN + '<span>' + esc(t('elsewhere2')) + '</span></p>' : '') + btn('signhere', t('signHere'), 'ld-btn--glass ld-btn--block') + '</section>';
  }
  function oldHTML() {
    var back = '<button type="button" class="cx-quiet cx-quiet--top" data-cx="oldback">‹ ' + esc(t('oldBack')) + '</button>';
    if (ST.url) return back + '<h2 class="ld-label cx-first">' + esc(t('linkT')) + '</h2><p class="cx-url" tabindex="0" aria-label="' + esc(t('linkA')) + '">' + esc(ST.url) + '</p>' +
      btn('copy', t(ST.copied ? 'copied' : 'copy'), 'ld-btn--primary ld-btn--block cx-copy') + '<p class="cx-once">' + esc(t('once')) + '</p>' + (ST.msgAt === 'copy' ? msg() : '') + howHTML();
    return back + '<p class="cx-note cx-oldlead">' + esc(t('oldLead')) + '</p>' + msg() + btn('make', t(ST.busy === 'new' ? 'making' : 'make'), 'ld-btn--glass ld-btn--block', {off: !!ST.busy, busy: ST.busy === 'new'});
  }
  function top() { return ST.msg && !ST.msgAt ? msg() : ''; }
  function html() {
    var lead = '<p class="cx-lead">' + esc(t('leadYes')) + '</p>';
    if (ST.oa && ST.oa.bad) return lead + '<p class="cx-msg is-on" role="status">' + esc(t(ST.oa.bad)) + '</p>' + canHTML();
    if (ST.oa && ST.oa.leaving) return lead + '<p class="cx-wait">' + SPIN + '<span>' + esc(t('yesBack')) + '</span></p>';
    if (ST.load === 'busy' || (ST.oa && ST.oa.busy)) return lead + '<p class="cx-wait">' + SPIN + '<span>' + esc(t('adding')) + '</span></p>' + canHTML();
    if (ST.load === 'fail') return lead + '<p class="cx-msg is-on" role="status">' + esc(t('fail')) + '</p>' + btn('retry', t('retry'), 'ld-btn--glass ld-btn--block') + canHTML();
    if (ST.load === 'not_yet') return lead + '<p class="cx-msg is-on" role="status">' + esc(t('notYet')) + '</p>' + canHTML();
    if (shut()) { var el = signedIn() ? '' : elseHTML(); return lead + (signedIn() ? '<p class="cx-note">' + esc(t('members')) + '</p>' : el) + canHTML() + (el ? '' : '<div class="cx-foot">' + btn('add', t('addT'), 'ld-btn--primary ld-btn--block') + '</div>'); }
    if (ST.old) return oldHTML();
    var ask = askHTML(), q = asking().length > 0, none = !ST.links || !ST.links.length, foot = none && !ST.tk && !q;
    var typing = ST.codeOpen && !q && !ST.tk;      /* the box for an assistant's code sits at the top, where the keyboard leaves it in view */
    return lead + top() + ask + (typing ? codeHTML() : '') + listHTML() +
      (q ? '' : ST.tk ? ticketHTML() : foot ? '' : '<div class="cx-addrow">' + btn('add', t(ST.busy === 'add' ? 'adding' : 'addMore'), 'ld-btn--glass ld-btn--block', {off: !!ST.busy, busy: ST.busy === 'add'}) + '</div>') +
      (ST.links && ST.links.length && !q && !ST.tk ? alHTML() + (W.StudioMe ? W.StudioMe.card() : '') : '') + jobsHTML() + canHTML() + (q || ST.tk || typing ? '' : codeHTML()) +
      (q || ST.tk ? '' : '<button type="button" class="cx-quiet" data-cx="old">' + esc(t('oldWay')) + '</button>') +
      (foot ? '<div class="cx-foot">' + btn('add', t(ST.busy === 'add' ? 'adding' : 'hoAdd', {n: C.HELPER.name}), 'ld-btn--primary ld-btn--block', {off: !!ST.busy, busy: ST.busy === 'add'}) + '</div>' : '');
  }

  function jobsHTML() {
    if (!ST.jobs || !ST.jobs.length) return '';
    /* 29 Dec 2026, evening: the videos themselves stand on the Studio's front page now (studio/ai-shelf.js); here one row leads to them */
    if (W.StudioShelf) return '<button type="button" class="ld-btn ld-btn--glass ld-btn--block" data-cx="shelf"><span>' + esc(W.StudioShelf.t('title') + ' (' + ST.jobs.length + ')') + '</span></button>';
    var idle = ST.jobs.some(function (j) { return j.state !== 'ready'; });
    return '<h2 class="ld-label">' + esc(t('readyT')) + '</h2>' + (idle ? '<p class="cx-note cx-jobnote">' + esc(t(ST.links && ST.links.length ? 'jobsWait' : 'jobsNone')) + '</p>' : '') + ST.jobs.map(function (j) {
      var media = (j.files || []).map(function (f) {
        if (!f.url) return '';
        return f.kind === 'video' ? '<video class="cx-vid" src="' + esc(f.url) + '" playsinline controls preload="metadata"></video>'
          : '<img class="cx-img" alt="" src="' + esc(f.url) + '">';
      }).join('');
      var dl = (j.files || []).filter(function (f) { return f.url; }).map(function (f, i) {
        return '<a class="ld-btn ld-btn--glass" href="' + esc(f.url) + '" download="' + esc(f.name || ('file-' + (i + 1))) + '">' + esc(t('download')) + ' ' + (i + 1) + '</a>'; }).join('');
      return '<section class="ld-card cx-card"><p class="cx-note"><b>' + esc(tidy(j.title) || j.kind) + '</b> · ' + esc(j.state === 'ready' ? t('readyT') : t('queuedT')) + '</p>' + media +
        '<div class="cx-acts">' + dl +
        (j.state === 'ready' ? '<button type="button" class="ld-btn ld-btn--primary" data-cx="post" data-id="' + esc(j.id) + '"><span>' + esc(t('postTap')) + '</span></button>' : '') +
        '<button type="button" class="ld-btn ld-btn--danger" data-cx="jobdel" data-id="' + esc(j.id) + '"><span>' + esc(t('del')) + '</span></button></div></section>';
    }).join('');
  }
  function body() { var el = P.get(PID); return el ? el.querySelector('.st-pg-b') : null; }
  function paint(keep) {
    var b = body(); if (!b || !ST) return;
    var act = D.activeElement && b.contains(D.activeElement) ? D.activeElement.getAttribute('data-cx') : '';
    b.innerHTML = html(); b.setAttribute('data-state', ST.load !== 'ok' ? ST.load : b.querySelector('.cx-foot') ? 'off' : ST.url ? 'new' : 'on');
    if (keep && act) { var f = b.querySelector('[data-cx="' + act + '"]'); if (f) try { f.focus({preventScroll: true}); if (act === 'codein') f.setSelectionRange(f.value.length, f.value.length); } catch (e) { } }
  }
  function apply(j) {
    ST.load = 'ok'; ST.on = j.on === true; ST.since = j.since || ''; ST.used = j.used || ''; ST.waiting = Math.max(0, Math.round(+j.waiting || 0));
    ST.links = Array.isArray(j.links) ? j.links : []; if (Array.isArray(j.asks)) ST.asks = j.asks; ST.saved = Math.max(0, Math.round(+j.saved || 0)); ST.own = Math.max(0, Math.round(+j.own || 0)); ST.backed = j.backed === true;
    if (typeof j.url === 'string' && C.doorOf(j.url.replace(/^https?:\/\/[^/]+/, '')).door === 'link') ST.url = j.url;
    if (!ST.on) ST.url = ''; AL.links = ST.links.length;
  }
  function load() {
    if (shut()) { ST.load = 'ok'; ST.on = false; ST.out = !!(ST.oa || ST.linkCode); return paint(); }      /* signed out or no member: the page explains, the button leads to the sheet */
    ST.load = 'busy'; paint();
    var me = ST;
    call({action: 'link_state'}).then(function (j) { if (ST !== me) return; apply(j); paint(); later(); loadJobs(); sync(); poll(); }, function (e) {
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
      call({action: 'link_new'}).then(function (j) { if (ST !== me) return; ST.busy = ''; ST.backing = ''; ST.old = true; apply(j); paint(); later(); var u = body() && body().querySelector('.cx-url'); if (u) try { u.focus({preventScroll: true}); } catch (e) { } },
        function (e) { if (ST !== me) return; ST.busy = ''; var m = String(e && e.message || ''); if (!gate(e)) ST.msg = t(m === 'limit' ? 'limit' : m === 'not_yet' ? 'notYet' : 'fail'); paint(true); });
    }, wait);
  }
  /* "Switch off" ends an assistant's way in: the first tap asks in the button itself (it stays where it is), the second does it */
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
  /* ---------- one Yes: the flows ---------- */
  /* the open doors of the server: no session, no secret */
  function openCall(path, body) {
    return fetch(S.SBURL + '/functions/v1/' + C.FN + '/' + path, {method: 'POST', cache: 'no-store', headers: {'Content-Type': 'application/json'}, body: JSON.stringify(body)})
      .then(function (r) { return r.json().then(function (j) { j = j || {}; j.status = r.status; return j; }, function () { return {status: r.status, error: 'fail'}; }); });
  }
  /* the list of asks changed: say so once, and fetch the list of assistants again when one has just been let in */
  function takeAsks(list) {
    if (!ST || !Array.isArray(list)) return;
    var before = JSON.stringify(ST.asks || []), was = {}, done = false;
    (ST.asks || []).forEach(function (a) { was[a.id] = a.state; });
    list.forEach(function (a) { if (a.state === 'done' && was[a.id] && was[a.id] !== 'done') done = true; });
    ST.asks = list;
    if (ST.tk && list.some(function (a) { return a.id === ST.tk.id && a.state !== 'open'; })) ST.tk = null;      /* the assistant used the code */
    if (done) { ST.msg = t('yesDone'); ST.msgAt = ''; refresh(); }
    if (before !== JSON.stringify(list)) paint(true);
  }
  function refresh() { var me = ST; return call({action: 'link_state'}).then(function (j) { if (ST !== me) return; var url = ST.url; apply(j); ST.url = url; paint(true); loadJobs(); }, function () { }); }
  function need() {
    if (!ST) return false;
    if (ST.oa && ST.oa.poll && !ST.oa.leaving && !ST.oa.bad && (ST.oa.said || shut())) return true;
    if (ST.tk) return true;
    return (ST.asks || []).some(function (a) { return a.state === 'waiting' || (a.state === 'approved' && a.kind === 'device'); });
  }
  function poll() { clearTimeout(pollT); if (need()) pollT = setTimeout(tick, (C.ASK.every || 3) * 1000); }
  function tick() {
    var me = ST; if (!me) return;
    if (ST.tk && Date.now() > ST.tk.until) { ST.tk = null; ST.msg = t('codeOld'); ST.msgAt = ''; paint(true); }
    if (ST.oa && ST.oa.poll && !ST.oa.leaving && (ST.oa.said || shut())) return waitOnce();
    if (ST.out && !shut()) { ST.out = false; return load(); }      /* signed in on this page meanwhile */
    if (!need()) return;
    call({action: 'ask_mine'}).then(function (j) { if (ST !== me) return; takeAsks(j && j.asks); poll(); }, function () { if (ST === me) poll(); });
  }
  /* the browser way: has the person said Yes (here, or in the app with the code)? Then hand the one-time code to the assistant */
  function waitOnce() {
    var me = ST, oa = ST.oa;
    openCall('wait', {poll: oa.poll}).then(function (j) {
      if (ST !== me || ST.oa !== oa) return;
      if (j.state === 'granted' && j.code) return back(j.code, '', j.iss);
      if (j.state === 'denied') return back('', 'access_denied');
      if (j.state === 'gone' || j.state === 'done') { ST.oa = {bad: 'askGone'}; return paint(); }
      poll();
    }, function () { if (ST === me) poll(); });
  }
  function back(code, err, iss) {
    var oa = ST.oa, u = oa.redirect_uri; if (!u || !C.redirectOk(u)) { ST.oa = {bad: 'askBad'}; return paint(); }
    var q = (code ? 'code=' + encodeURIComponent(code) : 'error=' + encodeURIComponent(err)) + (oa.state ? '&state=' + encodeURIComponent(oa.state) : '') + (iss ? '&iss=' + encodeURIComponent(iss) : '');
    oa.leaving = true; paint(); clearTimeout(pollT);
    W.location.assign(u + (u.indexOf('?') < 0 ? '?' : '&') + q);
  }
  /* the person arrived through an assistant's link: register its request (browser way) or remember its code (waiting way) */
  function enter(i) {
    if (i.client_id) {
      var me = ST; ST.oa = {busy: true, state: i.state || ''};
      openCall('ask', i).then(function (j) {
        if (ST !== me) return;
        if (j.status !== 200 || !j.poll) { ST.oa = {bad: j.status === 429 ? 'askBusy' : 'askBad'}; return paint(); }
        ST.oa = {poll: j.poll, code: j.code, name: j.name, host: j.host, redirect_uri: j.redirect_uri, state: i.state || ''};
        ST.out = shut(); paint(); sync(); poll();
      }, function () { if (ST !== me) return; ST.oa = {bad: 'askBad'}; paint(); });
    } else if (i.code) { ST.linkCode = C.codeNorm(i.code); ST.out = shut(); }
  }
  /* signed in and a member: the code that came with the address becomes a question on this page */
  function sync() {
    if (!ST || ST.load !== 'ok' || shut() || ST.busy === 'code') return;
    var code = ST.oa && ST.oa.code && !ST.oa.mine ? ST.oa.code : ST.linkCode;
    if (code) claim(code);
  }
  function claim(code) {
    var me = ST; ST.busy = 'code'; ST.msg = ''; ST.msgAt = ''; paint(true);
    call({action: 'ask_claim', code: code}).then(function (j) {
      if (ST !== me) return; ST.busy = ''; ST.linkCode = ''; ST.inCode = ''; ST.codeOpen = false; ST.tk = null;
      if (ST.oa && ST.oa.code && C.codeNorm(ST.oa.code) === C.codeNorm(code)) ST.oa.mine = j.ask.id;
      takeAsks([j.ask].concat((ST.asks || []).filter(function (a) { return a.id !== j.ask.id; }))); paint(); poll();
    }, function (e) {
      if (ST !== me) return; ST.busy = ''; ST.linkCode = '';
      if (ST.oa && !ST.oa.mine && ST.oa.code) { ST.oa = {bad: 'askGone'}; return paint(); }
      if (!gate(e)) { ST.codeOpen = true; ST.msg = t(String(e && e.message) === 'no_code' ? 'codeNo' : 'fail'); ST.msgAt = 'code'; } paint(true);
    });
  }
  /* "Connect an assistant": a code for ten minutes and the sentence to hand over */
  function add() {
    if (!ST || ST.busy) return; if (shut()) { if (W.StudioMember) W.StudioMember.sheet('ai'); return; }
    var me = ST; ST.busy = 'add'; ST.msg = ''; ST.msgAt = ''; ST.copied = false; backup(); paint(true);
    call({action: 'ask_open'}).then(function (j) {
      if (ST !== me) return; ST.busy = '';
      ST.tk = {id: j.id, code: j.code, say: C.sayText(L, j.code), until: Date.now() + (+j.expires_in || C.ASK.life) * 1000};
      paint(); poll();
    }, function (e) { if (ST !== me) return; ST.busy = ''; var m = String(e && e.message || ''); if (!gate(e)) ST.msg = t(m === 'limit' ? 'limit' : m === 'not_yet' ? 'notYet' : 'fail'); paint(true); });
  }
  function copySay() {
    if (!ST || !ST.tk) return; var me = ST;
    S.copy(ST.tk.say).then(function (ok) {
      if (ST !== me) return; ST.copied = !!ok; ST.msg = ok ? '' : t('copyNo'); ST.msgAt = ok ? '' : 'copy'; paint(true); clearTimeout(copyT);
      if (ok) copyT = setTimeout(function () { if (ST === me && ST.copied) { ST.copied = false; paint(true); } }, 2200);
    });
  }
  function answer(id, yes) {
    if (!ST || ST.busy) return; var me = ST; ST.busy = 'ans'; ST.msg = ''; ST.msgAt = ''; paint(true);
    call({action: yes ? 'ask_yes' : 'ask_no', id: id}).then(function (j) {
      if (ST !== me) return; ST.busy = '';
      if (ST.oa && ST.oa.mine === id) {      /* the assistant waits in this browser: go back to it */
        if (!j.ok) { ST.oa = {bad: 'askGone'}; return paint(); }
        if (!yes) return back('', 'access_denied');
        ST.oa.said = true; ST.asks = j.asks || []; paint(); return waitOnce();
      }
      if (!j.ok) ST.msg = t('codeOld'); else if (!yes) ST.msg = t('noDone');
      takeAsks(j.asks || []); paint(true); poll();
    }, function (e) { if (ST !== me) return; ST.busy = ''; if (!gate(e)) ST.msg = t('fail'); paint(true); });
  }
  function offOne(id) {
    var me = ST; ST.sure = '';
    call({action: 'link_off', id: id}).then(function (j) { if (ST !== me) return; apply(j); ST.msg = t('offOne'); ST.msgAt = ''; paint(true); }, function (e) { if (ST !== me) return; if (!gate(e)) ST.msg = t('fail'); paint(true); });
  }
  function key(e) {
    var el = e.target; if (!ST || !el || !el.getAttribute || el.getAttribute('data-cx') !== 'codein') return;
    if (e.type === 'input') { ST.inCode = el.value; return; }
    if (e.key === 'Enter') { e.preventDefault(); codeGo(); }
  }
  function codeGo() { var c = C.codeNorm(ST.inCode); if (!c) { ST.msg = t('codeNo'); ST.msgAt = 'code'; return paint(true); } claim(c); }

  function add0() { if (W.StudioHandoff) W.StudioHandoff.open({onClose: function () { if (ST) load(); }}); }
  function tap(e) {
    var a = e.target.closest ? e.target.closest('[data-al]') : null; if (a && ST) return alTap(a.getAttribute('data-al'), function () { paint(true); }, add0);
    var b = e.target.closest ? e.target.closest('[data-cx]') : null; if (!b || !ST || b.disabled) return;
    var k = b.getAttribute('data-cx');
    if (k === 'make') return make();
    if (k === 'retry') return load();
    if (k === 'copy') return copy();
    if (k === 'offid') return sure('off:' + b.dataset.id, function () { offOne(b.dataset.id); });
    /* 29 Dec 2026, later: connecting is the same two taps as sending a video (studio/handoff.js): no code to wait for, no Yes to come
       back to. The code way below (add) stays for an assistant that starts from its own side. */
    if (k === 'shelf') return W.StudioShelf && W.StudioShelf.page();
    if (k === 'add') { if (W.StudioHandoff) return W.StudioHandoff.open({onClose: function () { if (ST) load(); }}); return add(); }
    if (k === 'copysay') return copySay();
    if (k === 'stopadd') { ST.tk = null; ST.msg = ''; paint(); return; }
    if (k === 'yes' || k === 'no') return answer(b.dataset.id, k === 'yes');
    if (k === 'havecode') { ST.codeOpen = true; ST.msg = ''; ST.msgAt = ''; paint(); var f = body() && body().querySelector('[data-cx="codein"]'); if (f) try { f.focus(); } catch (e2) { } return; }
    if (k === 'codego') return codeGo();
    if (k === 'codein') return;
    if (k === 'old') { ST.old = true; ST.msg = ''; ST.msgAt = ''; paint(); return; }
    if (k === 'oldback') { ST.old = false; ST.url = ''; ST.msg = ''; ST.msgAt = ''; paint(); return; }
    if (k === 'signhere') { if (W.StudioMember) W.StudioMember.sheet('ai'); ST.out = true; poll(); return; }
    if (k === 'jobdel') return call({action: 'job_delete', id: b.dataset.id}).then(loadJobs, function () { ST.msg = t('fail'); paint(true); });
    if (k === 'post') {
      var j = (ST.jobs || []).filter(function (x) { return x.id === b.dataset.id; })[0];
      var f = j && (j.files || []).filter(function (x) { return x.kind === 'video' && x.url; })[0] || j && (j.files || [])[0];
      var donePost = function () { return call({action: 'job_posted', id: b.dataset.id}).then(loadJobs); };
      if (f && navigator.share) return fetch(f.url).then(function (r) { return r.blob(); }).then(function (bl) {
        var file = new File([bl], f.name || 'lowispike.mp4', {type: bl.type});
        return navigator.canShare && navigator.canShare({files: [file]}) ? navigator.share({files: [file], title: tidy(j.title)}) : navigator.share({title: tidy(j.title), url: f.url});
      }).then(donePost, function () { /* user cancelled share: not posted */ });
      return donePost();
    }
  }
  function open() {
    ST = {jobs: [], links: [], asks: [], tk: null, oa: null, out: false, old: false, linkCode: '', inCode: '', codeOpen: false, load: 'busy', on: false, since: '', used: '', waiting: 0, saved: 0, own: 0, backed: false, url: '', busy: '', sure: '', sureAt: 0, msg: '', msgAt: '', copied: false, backing: '', sent: false};
    P.push(PID, {title: t('rowT'), html: '', cls: 'cx-page', onClose: function () { clearTimeout(againT); clearTimeout(sureT); clearTimeout(copyT); clearTimeout(pollT); ST = null; },   /* leaving forgets the link and stops asking */
      render: function (b) { b.addEventListener('click', tap); b.addEventListener('input', key); b.addEventListener('keydown', key); }});
    if (IN) { var i = IN; IN = null; enter(i); }
    load();
  }


  function loadJobs() {
    return call({action: 'jobs_pull'}).then(function (j) { if (typeof j.always === 'boolean' && !AL.busy) AL.on = j.always; if (ST) { ST.jobs = Array.isArray(j.jobs) ? j.jobs : []; paint(true); } }, function () { });
  }
  function jobCreate(body) {
    var b = Object.assign({}, body || {});
    /* 30 Dec 2026 (night): the person's saved content signature goes with every new job, so it starts from their style
       (studio/review-core.js keeps it; connect-core puts it into the payload and its rules) */
    if (!b.sig && W.StudioReviewCore && W.StudioReviewCore.sigTextStored) { var sg = W.StudioReviewCore.sigTextStored(); if (sg) b.sig = sg; }
    return call(Object.assign({action: 'job_create'}, b));
  }
  /* 29 Dec 2026, for the "Make a video" room (studio/remix.js): how many assistants are connected (asked at most once a minute; a
     no or no answer is 0, and the room then offers to connect one), the jobs as a plain list, and one job deleted. None of them
     opens anything. */
  var LK = {at: 0, n: 0, p: null};
  function links(fresh) {
    if (shut()) return Promise.resolve(0);
    if (!fresh && LK.p && Date.now() - LK.at < 60000) return LK.p;
    LK.at = Date.now(); LK.p = call({action: 'link_state'}).then(function (j) { LK.n = j && Array.isArray(j.links) ? j.links.length : j && j.on ? 1 : 0; return LK.n; }, function () { LK.at = 0; return 0; });
    return LK.p;
  }
  /* ---------- "Always approve" (29 Dec 2026, night) ----------
     Emmanuel: "Add an always-approve setting: with it on, the whole thing runs autonomously every morning for that human." Off until the
     person turns it on. The same card stands on the preview and on this page. The morning part needs one sentence said to the assistant
     once: it comes by on its own clock, and today's job waits for it here (studio-mcp job_next). */
  var AL = {on: null, links: 0, busy: false, copied: false, msg: ''}, alT = 0;
  function alKey() { return [AL.on, AL.links > 0, AL.busy, AL.copied, AL.msg].join(); }
  function alHTML() {
    var n = {n: C.HELPER.name}, on = AL.on === true;
    return '<section class="ho-al"><div class="ho-alr"><span><b id="alT">' + esc(t('alT')) + '</b><small id="alS">' + esc(t('alS', n)) + '</small></span><button type="button" class="ml-sw" data-al="sw" role="switch" aria-labelledby="alT" aria-describedby="alS" aria-checked="' + on + '"' + (AL.on === null || AL.busy ? ' disabled' : '') + '><i aria-hidden="true"></i></button></div>' +
      (on ? '<div class="ho-ald"><b>' + esc(t('alDay')) + '</b><small>' + esc(t(AL.links > 0 ? 'alDayS' : 'alDayJ', n)) + '</small>' + (AL.links > 0 ? '<p class="ho-text">' + esc(C.dailySay(L)) + '</p>' : '') +
        '<button type="button" class="ld-btn ld-btn--glass ld-btn--block" data-al="' + (AL.links > 0 ? 'copy' : 'join') + '"><span>' + esc(t(AL.links > 0 ? (AL.copied ? 'copied' : 'alCopy') : 'alJoin', n)) + '</span></button></div>' : '') +
      (AL.msg ? '<p class="cx-msg is-on" role="status">' + esc(AL.msg) + '</p>' : '') + '</section>';
  }
  /* draw: paints the page the card stands on; join: opens the page that connects the assistant */
  function alTap(k, draw, join) {
    if (k === 'join') return join();
    if (k === 'copy') return S.copy(C.dailySay(L)).then(function (ok) { AL.copied = !!ok; AL.msg = ok ? '' : t('copyNo'); draw(); clearTimeout(alT); if (ok) alT = setTimeout(function () { AL.copied = false; draw(); }, 2500); });
    if (k !== 'sw' || AL.busy || AL.on === null) return;
    var want = !AL.on; AL.busy = true; AL.msg = ''; AL.on = want; draw();
    call({action: 'always_set', on: want}).then(function (j) { AL.busy = false; AL.on = j.always === true; draw(); if (AL.on && W.StudioMe) W.StudioMe.ready({quiet: true}); if (AL.on) links(true).then(function (n) { AL.links = n; draw(); }); }, function (e) { AL.busy = false; AL.on = !want; if (!gate(e)) AL.msg = t('fail'); draw(); });
  }
  function jobList() { return shut() ? Promise.resolve({ok: false, shut: true, jobs: []}) : call({action: 'jobs_pull'}).then(function (j) { if (typeof j.always === 'boolean' && !AL.busy) AL.on = j.always; if (AL.on) links().then(function (n) { AL.links = n; }); var r = {ok: true, jobs: Array.isArray(j.jobs) ? j.jobs : [], always: j.always === true, expect: j.expect || null, now: j.now || '', can: j.can || {}, line: j.line || null}; if ('hour' in j) r.hour = j.hour; if (W.StudioPlan && j.plan) W.StudioPlan.took(j.plan, j.now); if (W.StudioMe && 'offer' in j) W.StudioMe.tookOffer(j.offer); if (W.StudioShelf) W.StudioShelf.took(r); return r; }, function () { return {ok: false, jobs: []}; }); }
  function jobDelete(id) { return call({action: 'job_delete', id: String(id || '')}).then(function (j) { return !!(j && j.ok); }, function () { return false; }); }
  /* a job with the person's own photos beside it (files: {'you.jpg': Blob, 'look.jpg': Blob or null}): the body first, then each
     photo to the address the server answered for it (it takes one file, for this job only). A photo that did not arrive takes the
     job back, so nothing half is left with the assistant. -> the job's id */
  function jobSend(body, files) {
    return jobCreate(body).then(function (j) {
      var ups = j && Array.isArray(j.uploads) ? j.uploads : [], names = Object.keys(files || {}).filter(function (n) { return files[n]; });
      if (!j || !j.id) throw new Error('fail');
      return Promise.all(names.map(function (n) {
        var u = ups.filter(function (x) { return x && x.name === n && x.url; })[0]; if (!u) return Promise.reject(new Error('fail'));
        return fetch(u.url, {method: 'PUT', headers: {'Content-Type': 'image/jpeg', 'x-upsert': 'true'}, body: files[n]}).then(function (r) { if (!r.ok) throw new Error('fail'); });
      })).then(function () { if (W.StudioShelf) W.StudioShelf.sent({id: j.id, kind: body.kind, title: body.title || ''}); return j.id; }, function () { jobDelete(j.id); throw new Error('fail'); });
    });
  }
  /* a finished file as bytes, so "Save" keeps the person in the app (its address is another site's) */
  function fileBlob(u) { return fetch(String(u || '')).then(function (r) { if (!r.ok) throw new Error('gone'); return r.blob(); }); }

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

  /* the one time this page opens without its row: the person followed their assistant's link to say Yes */
  if (IN) setTimeout(function () { if (!ST) open(); }, 0);

  W.StudioConnect = {alHTML: alHTML, alTap: alTap, alKey: alKey, open: open, call: call, jobCreate: jobCreate, jobs: loadJobs, pull: pull, queue: queue, done: done, links: links, jobList: jobList, jobDelete: jobDelete, jobSend: jobSend, fileBlob: fileBlob, title: function () { return t('rowT'); }, sub: function () { return t('rowS'); }, icon: function () { return ICON; }};
})();
