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
   29 Dec 2026, night (Emmanuel: "preview first, official video only after approval", "always show a progress bar with a timer", "exactly
   what was spent"): the page follows the whole way of a video (connect-core.js flowOf, barOf, costOf):
     waiting     the two taps (copy, open)
     being made  a bar, a running clock, about how long in all, and the steps: what is done, what is now, what comes
     preview     the free preview with Approve, "Always approve", what it took, who said the words first, the pictures
     approved    nothing to do and nothing to send: the assistant looks every few minutes and starts by itself (29 Dec 2026, evening:
                 before, the page asked for a second link). Only when nothing happened for SLOW: open the chat and write "go on"
     finished    the video, Save, Post it, what both steps took, and the preview folded away
   30 Dec 2026 (Emmanuel, about a video that took eight hours: "I didn't even get the right result ... so that when giving it to clients
   they don't run into these mistakes"):
     stopped     the assistant said that it cannot go on, or ten minutes came nothing: no clock, no spinner; what it said, one button
     not begun   it opened the link and did nothing for four minutes, or it never came after Approve: the same page, the same button
     sent back   "Something is wrong" on a finished video: what is wrong, one tap, and it is made again from the approved pictures
   31 Dec 2026 (Emmanuel: "it's just lying, because every time it says it's going to tell something to [the assistant], it doesn't"): the app
   cannot send anything to the assistant, only the person can, by pasting. So every state in which the assistant has said nothing yet shows the
   same one button (copy and open) and the three things to do, never a spinner. On top of every page: which of the four steps this is.
   Nothing here ever posts or spends anything here, and the preview alone can always be saved: it is a finished free video too.
   Words and the sentence: studio/connect-core.js. Style: studio/connect.css (.ho-*). Nothing here opens by itself, and the page
   asks the server only while it is open and the phone shows it. */
(function () {
  'use strict';
  var W = window, D = document, S = W.STUDIO, C = W.StudioConnectCore, P = W.StudioPages, CN = W.StudioConnect;
  if (!S || !C || !P || !CN || W.StudioHandoff) return;
  var L = C.langOf(S.L), esc = S.esc, PID = 'handoff', GV = 'copied', WID = 'handoff-wrong', VID = 'handoff-review', GID = 'handoff-style', H = C.HELPER, EVERY = 6000, LONG = 30 * 60000, SLOW = 7 * 60;
  var RV = W.StudioReviewCore || null, VO = 'handoff-voice', RO = 'handoff-rolls';
  var XC = W.StudioTextCore || null, TID = 'handoff-text', TSID = 'handoff-texts', BIG = 'handoff-picture';
  var ST = null, pollT = 0, copyT = 0, sureT = 0, sure2T = 0, tockT = 0;
  function t(k, o) { o = o || {}; o.n = H.name; return C.t(k, L, o); }
  var SVG = 'viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"';
  var TICK = '<svg class="ho-ic" ' + SVG + '><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>', SPIN = '<span class="st-spin ho-spin" aria-hidden="true"></span>';
  function body() { var el = P.get(PID); return el ? el.querySelector('.st-pg-b') : null; }
  function btn(k, label, cls, n, o) { o = o || {}; return '<button type="button" class="ld-btn ld-btn--block ' + cls + '" data-ho="' + k + '"' + (o.off ? ' disabled' : '') + '>' + (n ? '<b class="ho-n" aria-hidden="true">' + n + '</b>' : '') + (o.tick ? TICK : '') + '<span>' + esc(label) + '</span></button>'; }
  function canShare() { try { return typeof navigator.share === 'function'; } catch (e) { return false; } }
  function job() { return ST && ST.jobs ? ST.jobs.filter(function (j) { return j.id === ST.job; })[0] || null : null; }
  /* the server's clock: a phone that goes ten minutes wrong still shows the right time */
  function now() { return Date.now() + (ST && ST.skew || 0); }
  function files(j) { return (j && j.files || []).filter(function (f) { return f && f.url; }); }
  function film(j, of) { return files(j).filter(function (f) { return f.kind === 'video' && (!of || f.of === of); })[0] || null; }
  /* in the order of the video (still-1, still-2 …), the picture of whose words these are and the collage last */
  function pics(j) { return files(j).filter(function (f) { return f.kind !== 'video'; }).map(function (f, i) { return [C.picRank(f.name), i, f]; }).sort(function (a, b) { return a[0] - b[0] || a[1] - b[1]; }).map(function (x) { return x[2]; }); }
  function shots(j) { return pics(j).filter(function (f) { return C.isStill(f.name); }); }
  function bar(j) { return C.barOf(j, now(), ST.expect); }
  /* the finished video came back for a correction, and the assistant has to be told */
  function redo(j) { return j && j.state === 'approved' ? C.redoOf(j) : null; }
  /* which page this is: send | make | prev | go | done | gone */
  function view(j) {
    if (!j) return 'send'; if (C.DONE_STATES.indexOf(j.state) >= 0) return 'done'; if (j.state === 'preview_ready') return 'prev';
    var b = bar(j); if (b && b.told) return 'make'; return j.state === 'approved' ? (b && b.on ? 'make' : 'go') : j.state === 'working' ? 'make' : C.changeOf(j) ? 'again' : 'send';
  }
  function clock(sec) { var h = Math.floor(sec / 3600), m = Math.floor(sec / 60) % 60, x = sec % 60, two = function (n) { return (n < 10 ? '0' : '') + n; }; return h ? h + ':' + two(m) + ':' + two(x) : m + ':' + two(x); }

  /* ---------- the four steps (31 Dec 2026): on top of every page of a video, so that everyone sees where they are ---------- */
  /* the words are what is really going on (making the clips, a break, no news), never a fixed name for the step (31 Dec 2026, late) */
  function pathHTML(j) {
    var s = j ? C.stepOf(j, now(), ST && ST.expect) : {n: 1}, b = j ? bar(j) : null, i, o = ''; if (!s) return '';
    for (i = 1; i <= 4; i++) o += '<i class="' + (i < s.n ? 'is-was' : i === s.n ? 'is-now' : '') + '"></i>';
    return '<div class="ho-path"><span aria-hidden="true">' + o + '</span><small>' + esc(t('paN', {a: s.n}) + ': ' + (b && b.on ? t(C.headOf(b), {m: C.GEN}) : t('pa' + s.n))) + '</small></div>';
  }

  /* ---------- the parts ---------- */
  function lead(k, o) { return '<p class="cx-lead ho-lead">' + esc(t(k, o)) + '</p>'; }
  function msg() { return '<p class="cx-msg' + (ST.msg ? ' is-on' : '') + '" id="hoMsg" role="status">' + esc(ST.msg || '') + '</p>'; }
  function delBtn() { return '<button type="button" class="st-quiet ho-del" data-ho="del">' + esc(t(ST.sure ? 'hoDelSure' : 'hoDel')) + '</button>'; }
  /* 2 Jan 2027 (the owner: "add a button 'this is wrong, retry it' in that window, so I can do that before it generates the video"): while a
     free preview is being made, and under one that is here. A day opens its own questions again (day-film.js), everything else says what is wrong */
  function freshBtn(j) {
    var day = j && j.payload && j.payload.redo && W.StudioDayFilm, mid = j && (j.state === 'queued' || j.state === 'working'); if (!j || !(day && (mid || j.state === 'preview_ready')) && !(mid && ST.can.fresh === true && !AXP(j))) return '';
    return '<section class="ho-fresh">' + btn(day ? 'fresh' : 'wrong', t('frB'), 'ld-btn--glass') + '<p class="ho-fine">' + esc(t('frS')) + '</p></section>';
  }
  function fresh() {
    var j = job(), r = j && j.payload && j.payload.redo, M = W.StudioDayFilm, me = ST; if (!r || !M) return;
    M.open({again: {id: j.id, day: r.day, life: r.life, goal: r.goal, sound: r.sound, me: r.me, key: r.key, onClose: me.onClose0, onGone: me.onGone}});
  }
  function video(f) { return '<video class="ho-vid" src="' + esc(f.url) + '" playsinline controls preload="auto"' + (ST.poster ? ' poster="' + esc(ST.poster) + '"' : '') + '></video>'; }
  function picsHTML(l) { return l.length ? '<div class="ho-pics">' + l.map(function (f, i) { return '<a href="' + esc(f.url) + '" target="_blank" rel="noopener" aria-label="' + esc(t('hoPic', {i: i + 1})) + '"><img alt="" loading="lazy" src="' + esc(f.url) + '"></a>'; }).join('') + '</div>' : ''; }
  /* every single picture at once: to post them as pictures to swipe through */
  function allBtn(j) { var n = shots(j).length; return n > 1 ? btn('pics', t('hoPicsAll', {i: n}), 'ld-btn--glass', '', {off: ST.busy === 'pics'}) : ''; }
  /* the two taps: copy (or the phone's Send sheet while the assistant's address is not known) and open. Until its address is there they wait. */
  function taps(txt, label) {
    var off = !txt, shr = !H.open && canShare();
    return (shr ? btn('share', t('hoShare'), 'ld-btn--primary', '', {off: off}) + btn('copy', t(ST.copied ? 'hoCopied' : 'hoCopy2'), 'ld-btn--glass', '', {tick: ST.copied, off: off})
      : btn('copy', t(ST.copied ? 'hoCopied' : label || 'hoCopy'), 'ld-btn--primary', H.open ? '1' : '', {tick: ST.copied, off: off}) + (H.open ? '<a class="ld-btn ld-btn--block ld-btn--glass" data-ho="open" href="' + esc(H.open) + '" target="_blank" rel="noopener"><b class="ho-n" aria-hidden="true">2</b><span>' + esc(t('hoOpen')) + '</span></a>' : ''));
  }
  /* what one step took, in rows; what the assistant did not say stands there as "not said" */
  function billHTML(j) {
    var reps = j.reports || {}, l = ['official', 'final', 'preview'].filter(function (k) { return reps[k]; }); if (!l.length) return '';
    return '<section class="ho-bill" aria-label="' + esc(t('rcT')) + '"><h2>' + esc(t('rcT')) + '</h2>' + l.map(function (k) {
      var c = C.costOf(C.billOf(reps, k), k, L, mute(j));      /* made again: what it took before counts too */
      return (l.length > 1 ? '<h3>' + esc(t(k === 'preview' ? 'pgPrev' : 'pgOff')) + '</h3>' : '') + '<p class="ho-line">' + esc(c.line) + '</p><dl>' + c.rows.map(function (r) { return '<div><dt>' + esc(r[0]) + '</dt><dd>' + esc(r[1]) + '</dd></div>'; }).join('') + '</dl>'; }).join('') + '</section>';
  }
  /* the words follow somebody's viral video: that is said, with the way to it */
  function fromHTML(j) {
    var x = XC ? XC.current(j).source : null; if (!x || !x.creator) return ''; var v = S.fmtViews ? S.fmtViews(x.views) : String(x.views || ''), link = /^https:\/\//.test(x.link || '') ? x.link : '';
    return '<p class="ho-from">' + esc(t('wdFrom', {c: x.creator, v: v})) + (link ? ' <a href="' + esc(link) + '" target="_blank" rel="noopener">' + esc(t('wdLink')) + ' ›</a>' : '') + '</p>';
  }

  /* ---------- the page ---------- */
  function doneHTML(j) {
    var cut = C.editedOf(j), v = file(j), all = pics(j), old = v && film(j, 'official') ? film(j, 'preview') : null, off = !!film(j, 'official');
    if (v && v.kind !== 'video') v = null; if (!v && !all.length) return '<p class="cx-msg is-on" role="status">' + esc(t('hoGone')) + '</p>' + delBtn();
    var lk = C.reviewOf(j, now()), ed = lk ? null : C.editOf(j, now()), ry = canRedo(j) && ST.can.look, txt = v && clean(j) && v.of !== 'edited';
    return (lk ? lookHTML(j, lk) : ed ? editHTML(j, ed) : lead(cut ? 'edReady' : off ? 'ofLead' : 'hoReady')) + (cut ? pickHTML(cut) : '') + (v ? video(v) : picsHTML(all)) + (cut && !ST.orig ? songHTML(cut) : '') + (lk || ed ? '' : msg()) +
      (txt ? btn('text', TX('txtOn'), 'ld-btn--primary', '', {off: ST.busy === 'text'}) : '') + btn('save', t(v ? 'hoSave' : 'hoSavePic'), txt ? 'ld-btn--glass' : 'ld-btn--primary') + btn('post', t('hoPost'), 'ld-btn--glass') +
      (AXP(j) ? AXP(j).note() : canRedo(j) && ST.can.edit && !lk && !ed ? wishBtn('edit', 'edGo', 'ld-btn--glass') + '<p class="ho-fine ho-near">' + esc(t(mute(j) ? 'edGoM' : 'edGoS')) + '</p>' : '') + (AXP(j) ? '' : ry ? lk || ed ? '' : wishBtn('retry', 'ryGo', 'ld-btn--glass') + '<p class="ho-fine ho-near">' + esc(t('ryGoS')) + '</p>' : canRedo(j) ? '<button type="button" class="st-quiet ho-wrong" data-ho="wrong">' + esc(t('rdGo')) + '</button>' : '') + fromHTML(j) + billHTML(j) +
      (off && (old || all.length) ? '<details class="ho-more"><summary>' + esc(t('pvSeen')) + '</summary>' + (old ? '<video class="ho-vid ho-old" src="' + esc(old.url) + '#t=0.5" playsinline controls preload="metadata"></video>' : '') + picsHTML(all) + allBtn(j) + '</details>' : v ? picsHTML(all) + allBtn(j) : '') + delBtn();
  }
  /* 31 Dec 2026 (night, Emmanuel: "a retry button ... and then we do it within [the assistant's] app and not inside of my app ... He looks at the
     video, tells them exactly what went wrong"): one tap copies the sentence and opens the assistant. The talk about what is wrong, and the yes,
     are there. Until that yes the finished video stays here as it is. */
  function wishBtn(what, k, cls) { return ST.url && H.open ? '<a class="ld-btn ld-btn--block ' + cls + '" data-ho="' + what + '" href="' + esc(H.open) + '" target="_blank" rel="noopener"><span>' + esc(t(k)) + '</span></a>' : btn(what, t(k), cls); }
  function lookHTML(j, lk) { return lead('ryLead') + '<p class="ho-sub">' + esc(t(lk.seen ? 'rySeen' : 'ryPaste')) + '</p>' + wishBtn('retry', 'ryOpen', 'ld-btn--primary') + msg() + btn('keepit', t('ryOff'), 'ld-btn--glass') + '<p class="ho-fine ho-near">' + esc(t('ryStay')) + '</p>'; }
  /* 1 Jan 2027 (Emmanuel: "another button in here, which is Edit with [the assistant] ... cuts out the pauses, the mistakes, repetitive words"):
     the same one tap. The cut comes back beside the finished video; two words above the picture choose which one is shown, saved and posted. */
  function editHTML(j, ed) { var x = C.editNews(ed, L, now()); return '<p class="cx-lead ho-lead">' + esc(x.head) + '</p><p class="ho-sub">' + esc(x.sub) + '</p>' + wishBtn('edit', 'ryOpen', x.mine ? 'ld-btn--primary' : 'ld-btn--glass') + msg() + btn('noedit', t('edOff'), 'ld-btn--glass') + '<p class="ho-fine ho-near">' + esc(t('edStay')) + '</p>'; }
  function pickHTML() { return '<div class="ld-seg ho-pick" role="group" aria-label="' + esc(t('edPick')) + '">' + [['cut', 'edNew', !ST.orig], ['orig', 'edOld', !!ST.orig]].map(function (x) { return '<button type="button" data-ho="' + x[0] + '" aria-pressed="' + x[2] + '" class="' + (x[2] ? 'is-on' : '') + '">' + esc(t(x[1])) + '</button>'; }).join('') + '</div>'; }
  function songHTML(c) { return (c.did ? '<p class="ho-fine">' + esc(c.did) + '</p>' : '') + (c.song ? '<p class="ho-sub ho-song">' + esc(c.song_link ? t('edSong', {x: c.song, a: /tiktok\.com/.test(c.song_link) ? 'TikTok' : 'Instagram'}) : t('edFind', {x: c.song})) + (c.song_link ? ' <a href="' + esc(c.song_link) + '" target="_blank" rel="noopener">' + esc(t('edHear')) + ' ›</a>' : '') + '</p>' : ''); }
  function editSet(on) { var j = job(), me = ST; if (!j || j.state !== 'official_ready') return; me.editAt = on ? new Date(now()).toISOString() : ''; editMark(j); CN.call({action: 'job_edit', id: j.id, on: on}).then(function () { if (W.StudioShelf) W.StudioShelf.load(true); }, function () { }); }
  function editMark(j) { j.reports = Object.assign({}, j.reports); if (ST.editAt) { j.reports.edit = {at: ST.editAt}; delete j.reports.look; } else delete j.reports.edit; }
  function edit(e) {
    var me = ST, j = job(); if (!j || !canRedo(j)) return e.preventDefault(); me.wish = 'edit';
    if (!me.url) { e.preventDefault(); me.rySoon = true; me.msg = t('txBusy'); paint(true); return address(); }
    give(e, textOf(j), {talk: true, onOpen: function () { if (ST !== me) return; me.editAsk = false; editSet(true); me.since = Date.now(); paint(true); tick(); }});
  }
  /* the tap is written down like the one that sends a preview: when the server did not get it, it is said again with the next look */
  function lookSet(on) { var j = job(), me = ST; if (!j || j.state !== 'official_ready') return; me.lookAt = on ? new Date(now()).toISOString() : ''; lookMark(j); CN.call({action: 'job_look', id: j.id, on: on}).then(function () { if (W.StudioShelf) W.StudioShelf.load(true); }, function (e) { if (ST === me && String(e && e.message) === 'limit') { me.lookAt = ''; lookMark(j); me.msg = t('rdMax'); paint(true); } }); }
  function lookMark(j) { j.reports = Object.assign({}, j.reports); if (ST.lookAt) j.reports.look = {at: ST.lookAt}; else delete j.reports.look; }
  function retry(e) {
    var me = ST, j = job(); if (!j || !canRedo(j)) return e.preventDefault(); me.wish = 'retry'; if ((redoOld(j).n || 0) >= C.REDO.max) { e.preventDefault(); me.msg = t('rdMax'); return paint(true); }
    if (!me.url) { e.preventDefault(); me.rySoon = true; me.msg = t('txBusy'); paint(true); return address(); }
    give(e, textOf(j), {talk: true, onOpen: function () { if (ST !== me) return; lookSet(true); me.since = Date.now(); paint(true); tick(); }});
  }
  function redoOld(j) { return C.redoOf(j) || {}; }
  /* 30 Dec 2026 (night): the picture check was retried and the new preview is here: say so plainly, once it really is newer */
  function retried(j) { var r = C.changeOf(j) || C.retryOf(j); return !!(r && j.preview_at && Date.parse(j.preview_at) > (Date.parse(r.at || '') || 0)); }
  /* the saved-style line: one honest line, and the way to see it and forget it */
  function sigHTML() {
    if (!RV || !RV.sigTextStored()) return '';
    return '<p class="ho-fine ho-near">' + TICK + '<span>' + esc(t('rvSig')) + '</span> <button type="button" class="wk-go" data-ho="style">' + esc(t('rvSigSee')) + ' ›</button></p>';
  }
  /* 1 Jan 2027: the overnight video (studio/axiom.js) has its own words for three pages: a plan, frames, hours */
  function AXP(j) { var x = W.StudioAxiom; return x && x.is(j) ? x : null; }
  function axParts(j) { return {btn: btn, msg: msg(), busy: !!ST.busy, del: delBtn(), now: now(), pics: picsHTML(shots(j)), again: canChange(j) && canLook(j), go: goPart(j)}; }
  function prevHTML(j) {
    if (AXP(j)) return AXP(j).prev(j, axParts(j));
    var v = film(j, 'preview') || film(j); if (!v) return '<p class="cx-msg is-on" role="status">' + esc(t('hoGone')) + '</p>' + delBtn();
    /* 30 Dec 2026: what the finished one uses of the week stands beside the OK, always; an older server sends no numbers: as before */
    var ask = PL() && j.sec && ST.can.plan ? PL().cardHTML({sec: j.sec, busy: !!ST.busy, sure: ST.sure2, held: ((j.reports || {}).preview || {}).held === true}) : '';
    /* 31 Dec 2026 (Emmanuel, a screenshot of eight buttons in a column): two answers, yes or change something. The pictures and the words are
       behind "Change something", everything else behind "More". */
    return '<section class="ho-only"><h2>' + esc(t('pvLead')) + '</h2><p>' + esc(retried(j) ? t('rvDone') + ' ' : '') + esc(j.payload && j.payload.day ? t('pvLeadD') + ' ' : '') + esc(t('pvLeadS')) + '</p></section>' + video(v) + sawHTML(j) + rollHTML(j) + (ask || btn('yes', t('pvYes'), 'ld-btn--primary', '', {off: ST.busy === 'yes'})) + msg() + (canChange(j) || canLook(j) || canWords(j) ? btn('wrong', t('chGo'), 'ld-btn--glass') : '<p class="ho-fine">' + esc(t('pvNo')) + '</p>') +
      (W.StudioMe ? W.StudioMe.placeNote(j, true) : '') + freshBtn(j) +
      '<details class="ho-more"><summary>' + esc(t('hoMore')) + '</summary>' + btn('save', t('pvSave'), 'ld-btn--glass') + CN.alHTML() + picsHTML(pics(j)) + allBtn(j) + fromHTML(j) + billHTML(j) + sigHTML() + delBtn() + '</details>';
  }
  /* 31 Dec 2026 (late): what will lie over the voice, and when, to read before the yes: never a surprise in the finished video */
  function rollHTML(j) {
    var l = C.brollPlan(j); return !l.length ? '' : '<div class="ho-roll"><b>' + esc(t(l.some(function (x) { return x.scene; }) ? 'brTs' : 'brT')) + '</b><ul>' + l.map(function (x) { return '<li>' + esc((x.t == null ? x.subject : t('brAt', {t: clock(Math.floor(x.t)), w: x.subject})) + (x.full ? ' (' + t('brFull') + ')' : '')) + '</li>'; }).join('') + '</ul></div>';
  }
  /* what the assistant said about its own look at the pictures: a preview is not taken without it (connect-core.js gateOf) */
  function sawHTML(j) { var r = (j.reports || {}).preview, n = shots(j).length; return r && n > 1 ? '<p class="ho-fine ho-near">' + TICK + '<span>' + esc(t(r.fixed > 0 ? 'rvSawF' : 'rvSaw', {i: n, f: r.fixed})) + '</span></p>' : ''; }
  function canVoice(j) { return canChange(j) && !mute(j) && !!film(j); }
  function canRoll(j) { return canChange(j) && ST.can.rolls === true && j.kind === 'talk_video' && !mute(j) && !!film(j) && !(j.payload && j.payload.make === 'photo'); }
  function rollSec(j) { return (j.sec && j.sec.all) || 0; }
  /* how many it has now: the ones the assistant said it made, else the number of the job */
  function rollsOf(j) { var l = C.brollPlan(j), p = j.payload || {}; return l.length || +p.broll_n || (p.broll || []).length; }
  function canLook(j) { return !!(RV && ST.can.retry && shots(j).length); }
  function canWords(j) { return !!(XC && ST.can.pick && (C.pickOf(j) || (j.payload && (j.payload.scripts || []).length) || j.words)); }
  function PL() { return W.StudioPlan || null; }
  /* ---------- the text (30 Dec 2026, night, Emmanuel): who is copied, and the whole words, before anything is made ----------
     One line on the job page (txLine) and the picker behind it: bento tiles, no typing. The words the person confirms
     there are the only ones a preview may use (job_pick); translate, remix and the creator's other videos are asked
     of the assistant through the bridge and land back here (reports.textback), honestly waited for, never promised. */

  function textLine(j) {
    if (!XC || !ST.can.pick) return ''; var c = XC.current(j); if (!c.text && !c.source) return '';
    var stale = (j.reports || {}).pick && (j.reports || {}).pick.stale && j.state !== 'preview_ready';
    return '<p class="ho-fine ho-near">' + esc(t('txLine', {c: c.source ? XC.who(c.source) : t('txGo'), h: c.source ? (c.source.hook || XC.segments(c.text)[0] || '') : XC.segments(c.text)[0] || '', s: t('txSec', {s: XC.seconds(c.text)})})) + ' <button type="button" class="wk-go" data-ho="text2">' + esc(t('txGo')) + ' ›</button></p>' + (stale ? '<p class="ho-fine ho-near">' + esc(t('txOld')) + '</p>' : '');
  }
  function tbody2() { var el = P.get(TID); return el ? el.querySelector('.st-pg-b') : null; }
  /* what the box shows right now: what the person typed, took or had translated, else the job's own text */
  function shownText(j) {
    var x = ST.text, c = XC.current(j), src = x.src || c.source;
    return {text: x.words == null ? c.text : x.words, source: src, id: src ? s2(src.id) : c.script_id};
  }
  function s2(v) { return String(v == null ? '' : v); }
  var LANGS = [['en', 'English'], ['de', 'Deutsch'], ['es', 'Español'], ['fr', 'Français'], ['it', 'Italiano'], ['pt', 'Português'], ['nl', 'Nederlands'], ['pl', 'Polski'], ['tr', 'Türkçe'], ['ar', 'العربية'], ['hi', 'हिन्दी'], ['ja', '日本語'], ['ko', '한국어'], ['zh', '中文']];
  /* 31 Dec 2026 (night: one text, one button; morning, Emmanuel: "Why don't you just allow me to edit the text in there myself ... there should
     be a see more ... and below that, I should be seeing the playlists"): the words stand in a box that can be typed in, a few lines of it
     until "See more"; below it every saved video, by playlist (studio/pick-video.js). A tap on one puts its whole text into the box. */
  function row1(k, label, o) { o = o || {}; return '<button type="button" class="ld-btn ld-btn--glass' + (o.wide ? ' ld-btn--block' : '') + '" data-tx="' + k + '"' + (o.v ? ' data-v="' + o.v + '"' : '') + (o.off ? ' disabled' : '') + '><span>' + esc(label) + '</span></button>'; }
  function isVideo(l) { return /^https:\/\/([a-z0-9-]+\.)*(tiktok\.com\/(@[^/]+\/(video|photo)\/|t\/|v\/)|(vm|vt)\.tiktok\.com\/\w|instagram\.com\/([^/]+\/)?(reel|reels|p|tv)\/|youtube\.com\/(watch|shorts)|youtu\.be\/)/i.test(s2(l)); }
  function secLine(j, text) { var n = XC.seconds(text), long = j.sec && n > j.sec * 1.25; return '<p class="ho-tx-sec' + (long ? ' is-long' : '') + '">' + esc(n ? t('txSec', {s: n}) + (long ? '. ' + t('txLong', {s: j.sec}) : '') : '') + '</p>'; }
  function extras(j) { var b = C.textbackOf(j); return ((j.payload && j.payload.scripts) || []).concat(b && b.candidates || []).filter(function (y) { return y && y.id && s2(y.script); }); }
  function textHTML(mode) {
    var j = job(), x = ST.text; if (!j || !x) return '<p class="cx-msg is-on" role="status">' + esc(t('hoGone')) + '</p>';
    var sh = shownText(j), segs = XC.segments(sh.text), src = sh.source, off = {off: x.busy}, wrap = function (h) { return '<div class="cx ho ho--text">' + h + '</div>'; };
    if (mode === 'lang') return wrap('<div class="ho-tx-tiles">' + LANGS.map(function (lg) { return row1('langgo', lg[1], {v: lg[0]}); }).join('') + '</div>');
    var card = src && PV() ? PV().find(src.id) : null;
    return wrap('<textarea class="ho-tx-box' + (x.open ? ' is-open' : '') + '" id="hoWords" rows="7" maxlength="' + C.LIMITS.words + '" aria-label="' + esc(t('txEdit')) + '" placeholder="' + esc(t('txPh')) + '"' + (x.busy ? ' readonly' : '') + '>' + esc(sh.text) + '</textarea>' +
      '<div class="ho-tx-under">' + secLine(j, sh.text) + '<button type="button" class="wk-go" data-tx="open" hidden>' + esc(t(x.open ? 'txLess' : 'txMore')) + '</button></div>' +
      (src ? '<p class="ho-from">' + esc(t('txFrom') + ' ' + XC.who(src)) + (isVideo(src.link) ? ' <a href="' + esc(src.link) + '" target="_blank" rel="noopener">' + esc(t('txWatch')) + ' ›</a>' : '') + '</p>' : '') + (x.msg ? '<p class="cx-msg is-on" role="status">' + esc(x.msg) + '</p>' : '') + (x.no && W.StudioFind && PV() && PV().find(x.no) ? W.StudioFind.line([PV().find(x.no)], '', x.no) : '') +
      '<button type="button" class="ld-btn ld-btn--block ld-btn--primary" data-tx="tuse"' + (x.busy || !segs.length ? ' disabled' : '') + '><span>' + esc(t(x.busy ? 'txBusy' : 'txUse')) + '</span></button>' +
      '<div class="ho-tx-tiles">' + row1('lang', t('txTranslate'), {off: x.busy || !segs.length}) + row1('remix', t('txRemix'), {off: x.busy || !segs.length}) + (x.was != null ? row1('orig', t('txOrig'), off) : '') + '</div>' +
      '<details class="ho-more"' + (x.copyI > 0 ? ' open' : '') + '><summary>' + esc(t('hoMore')) + '</summary><div class="ho-tx-tiles">' + row1('copy1', x.copyI > 0 ? (x.copyI >= segs.length ? t('txCopiedAll') : t('txCopyN', {a: x.copyI + 1, i: segs.length})) : t('txCopy1', {i: segs.length}), {off: !segs.length}) + row1('copyall', t('txCopyAll'), {off: !segs.length}) + '</div>' + (card && isVideo(src.link) ? row1('reread', t('txAgainR'), {wide: 1, off: x.busy}) : '') + '</details>' +
      (PV() ? '<h2 class="ho-tx-h">' + esc(t('txPick')) + '</h2>' + (LV() ? '<div class="rx-lv ho-lv">' + LV().html(null) + '</div>' : '') + PV().html({pl: x.pl, n: x.n, on: sh.id, extra: extras(j), badge: true}) : ''));
  }
  function PV() { return W.StudioPickVideo || null; }
  function LV() { return W.StudioPasteVideo || null; }      /* 31 Dec 2026: a link pasted here gives its words */
  /* the box is never painted over while somebody types in it; the chips and the page stay where they were scrolled to */
  function tpaint() {
    var b = tbody2(), s = P.get(TSID), q = s && s.querySelector('.st-pg-b'); if (!ST || !ST.text) return; if (q) q.innerHTML = textHTML(ST.text.mode); if (!b) return;
    var c = b.querySelector('.pv-chips'), at = c ? c.scrollLeft : 0; b.innerHTML = textHTML(); if ((c = b.querySelector('.pv-chips'))) c.scrollLeft = at; fit();
  }
  function fit() {
    var f = D.getElementById('hoWords'), x = ST && ST.text, g = tbody2() && tbody2().querySelector('[data-tx="open"]'); if (!f || !x) return;
    f.style.height = ''; var more = f.scrollHeight > f.clientHeight + 4; if (g) g.hidden = !more && !x.open; if (x.open && more) f.style.height = f.scrollHeight + 4 + 'px';
  }
  function typed(e) {
    var x = ST && ST.text, j = job(); if (!x || !j || e.target.id !== 'hoWords') return; x.words = e.target.value; x.copyI = 0; var b = tbody2(), l = b.querySelector('.ho-tx-sec'), has = !!x.words.trim();
    if (l) l.outerHTML = secLine(j, x.words); ['tuse', 'lang', 'remix', 'copy1', 'copyall'].forEach(function (k) { var g = b.querySelector('[data-tx="' + k + '"]'); if (g) g.disabled = !has; }); fit();
  }
  /* the languages are a page of their own, so that Back goes one step: to the text */
  function sub(m) { var x = ST.text; x.mode = m; P.push(TSID, {title: t('txTranslate'), html: '', cls: 'cx-page ho-page', onClose: function () { x.mode = 'main'; }, render: wire}); tpaint(); }
  function wire(b) { b.addEventListener('click', ttap); b.addEventListener('input', typed); }
  function openText() {
    var j = job(), me = ST, back; if (!j || !XC) return; back = C.textbackOf(j);
    me.text = {words: back && back.words || null, src: null, was: null, open: false, pl: '', n: 0, copyI: 0, mode: 'main', msg: '', busy: false};
    P.push(TID, {title: t('txEdit'), html: '', cls: 'cx-page ho-page', onClose: function () { if (LV()) LV().at(null); if (ST === me) { me.text = null; paint(true); } }, render: wire});
    if (LV()) LV().at({pick: function (id) { if (ST === me && me.text) { take(id); if (!me.text.busy) tpaint(); } }, paint: tpaint}); tpaint();
  }
  /* another video's text goes into the box; when its words are not known yet the app reads them from the link now */
  function take(v, again) {
    var me = ST, j = job(), x = me.text, y = extras(j).filter(function (q) { return s2(q.id) === v; })[0], card = PV() && PV().find(v), up = function () { var e = P.get(TID); if (e) e.scrollTop = 0; };
    if (x.busy || (!y && !card)) return; var src = card ? PV().srcOf(card) : y, text = again ? '' : card && PV().textOf(card) || y && s2(y.script) || '';
    var put = function (w) { x.words = w.slice(0, C.LIMITS.words); x.src = src; x.was = null; x.open = false; x.copyI = 0; x.msg = ''; x.no = ''; };
    if (text) { put(text); tpaint(); return up(); }
    var g = !again && W.StudioFind && W.StudioFind.guess(v); if (g) { put(g); x.msg = W.StudioFind.guessSay(); tpaint(); return up(); }   /* 31 Dec 2026: a guess is always called one */
    x.no = '';
    x.busy = true; x.msg = t('txRead'); tpaint(); up();
    PV().read(card).then(function (w) { if (ST !== me || me.text !== x) return; x.busy = false; if (w) put(w); else { x.msg = t('txNoRead'); x.no = v; } tpaint(); },
      function (e) { if (ST !== me || me.text !== x) return; x.busy = false; x.msg = ''; if (!gate(e)) x.msg = String(e && e.message) === 'share_used' && W.StudioHelper && W.StudioHelper.why(e) || t('txNoRead'); if (x.msg) x.no = v; tpaint(); });
  }
  /* translate and rewrite: the app's own AI, at once (DECISIONS.md "instant things"). Nothing is kept before "Use this text" */
  function quick(b2) {
    var me = ST, j = job(), x = me.text; if (!j || !x || x.busy) return; var src = shownText(j); if (!src.text.trim()) return; x.busy = true; x.msg = ''; tpaint();
    S.ai(b2.kind === 'translate' ? {action: 'translate', text: src.text.slice(0, 6000), to: b2.lang} : {action: 'remix', text: src.text.slice(0, 3000), samples: samples()}).then(function (r) {
      if (ST !== me || me.text !== x) return; x.busy = false; var v = String(r && r.text || '').trim(); if (v) { if (x.was == null) x.was = src.text; x.words = v; x.copyI = 0; } else x.msg = t('hoFail'); tpaint();
    }, function (e) { if (ST !== me || me.text !== x) return; x.busy = false; if (!gate(e)) x.msg = W.StudioHelper && W.StudioHelper.why(e) || t('hoFail'); tpaint(); });
  }
  function samples() { var a = W.StudioAcc && W.StudioAcc.cur ? W.StudioAcc.cur() || {} : {}; return [].concat(a.liked || [], a.wins || [], a.spoken || []).map(function (y) { return String(y && (y.t || y.text) || '').trim(); }).filter(function (y) { return y.length > 12; }).slice(0, 6); }
  function useText() {
    var me = ST, j = job(), x = me.text; if (!j || !x || x.busy) return; var sh = shownText(j); if (!sh.text.trim()) return;
    x.busy = true; x.msg = ''; tpaint();
    var src = sh.source ? {id: s2(sh.source.id), creator: s2(sh.source.creator), handle: s2(sh.source.handle), link: s2(sh.source.link), views: +sh.source.views || 0, hook: s2(sh.source.hook)} : null, body2 = {action: 'job_pick', id: j.id, script_id: sh.id || '', words: sh.text, lang: L, via: 'picker'};
    if (src) body2.source = src;
    CN.call(body2).then(function (r) {
      if (ST !== me) return; x.busy = false;
      var was = j.state; j.payload = Object.assign({}, j.payload || {}, {pick: {script_id: sh.id || '', words: sh.text, lang: L, via: 'picker', source: src}});
      var reps = Object.assign({}, j.reports || {}); reps.pick = {n: r.n || 1, at: new Date(now()).toISOString(), stale: was === 'preview_ready', script_id: sh.id || ''}; delete reps.textask; delete reps.textback;
      if (was === 'preview_ready') { delete reps.preview; delete reps.stuck; j.state = r.state || 'queued'; j.progress = null; j.started_at = null; j.preview_at = null; }
      j.reports = reps; me.went = false; me.copied = false; me.text = null; P.close(TID); me.ask = null; if (P.get(VO)) P.close(VO); if (P.get(WID)) P.close(WID); me.msg = t('txUsed'); me.since = Date.now(); paint(); address(); tick();
    }, function (e) { if (ST !== me || !me.text) return; x.busy = false; if (!gate(e)) x.msg = t(String(e && e.message) === 'limit' ? 'chMax' : 'hoFail'); tpaint(); });
  }
  function ttap(e) {
    var pv = e.target.closest ? e.target.closest('[data-pv]') : null, x0 = ST && ST.text; if (pv && x0) { var a = pv.getAttribute('data-pv'), z = pv.getAttribute('data-v'); if (a === 'pick') return take(z); if (a === 'pl') { x0.pl = z; x0.n = 0; } else x0.n = +z; return tpaint(); }
    var b = e.target.closest ? e.target.closest('[data-tx]') : null, x = ST && ST.text, j = job(); if (!b || !x || !j) return; var k = b.getAttribute('data-tx'), v = b.getAttribute('data-v');
    if (k === 'orig') { x.words = x.was; x.was = null; x.copyI = 0; return tpaint(); }
    if (k === 'open') { x.open = !x.open; b.textContent = t(x.open ? 'txLess' : 'txMore'); return fit(); }
    if (k === 'reread') return take(shownText(j).id, true);
    if (k === 'copy1' || k === 'copyall') {
      var sh = shownText(j), segs = XC.segments(sh.text); if (!segs.length) return;
      if (k === 'copyall') return S.copy(sh.text).then(function () { x.msg = t('txCopiedAll'); tpaint(); });
      var stp = XC.copyStep(x.copyI, segs.length); if (stp.done) { x.copyI = 0; return tpaint(); }
      return S.copy(segs[stp.i]).then(function () { if (ST && ST.text === x) { x.copyI = stp.next; tpaint(); } });
    }
    if (k === 'lang') return sub(k);
    if (k === 'langgo') { P.close(TSID); return quick({kind: 'translate', lang: v}); }
    if (k === 'remix') return quick({kind: 'remix'});
    if (k === 'tuse') return useText();
  }
  /* the preview is not right: said here, made again for no video time (30 Dec 2026: before, that was a trip to the assistant's chat) */
  function canChange(j) { return !!(ST && ST.can.again && j && j.state === 'preview_ready'); }
  /* the time of its last word, on every page while something is being made */
  function lastLine(b) { return b.told ? '<p class="ho-then">' + esc(C.toldSay(b, L, now())) + '</p>' : b.last ? '<p class="ho-fine ho-last">' + esc(t('pgLast', {t: C.hmOf(b.last, L, now())})) + '</p>' : ''; }
  function stepsHTML(b) {
    var l = (b.phase === 'official' ? ['picked_up', 'video', 'voiceover', 'editing', 'uploading'] : ['picked_up', 'images', 'voiceover', 'editing', 'uploading']).filter(function (k) { return k !== 'voiceover' || !b.mute; }), W0 = C.WORK, at = W0.indexOf(b.stage);      /* 30 Dec 2026: nobody speaks in a silent video */
    if (l.indexOf(b.stage) < 0) l = l.concat([b.stage]).sort(function (x, y) { return W0.indexOf(x) - W0.indexOf(y); });
    return '<ol class="ho-steps">' + l.map(function (k) {
      var i = W0.indexOf(k), was = i < at, is = i === at;
      return '<li class="' + (was ? 'is-was' : is ? 'is-now' : '') + '"' + (is ? ' aria-current="step"' : '') + '><i aria-hidden="true">' + (was ? TICK : is ? (b.silent ? '<b class="ho-still"></b>' : SPIN) : '') + '</i><span>' + esc(t('st_' + k)) + (is && b.of ? ' <em>' + esc(t('pgOf', {a: b.done, b: b.of})) + '</em>' : '') + '</span></li>'; }).join('') + '</ol>';
  }
  /* beside the time since the start. A video with the break of an hour in it has no usual length, so nothing about "longer" is said there */
  function aboutOf(b, j) { var x = j && j.sec && j.sec.six; return t(b.told ? 'toldSince' : 'pgSince') + '. ' + (b.phase === 'official' && (x && x.moves > C.HOUR || j && j.reports && j.reports.caps) ? '' : b.late ? t('pgLate', {w: t('st_' + b.stage)}) : t('pgAbout', {t: C.timeOf(b.expect, L, true)})); }
  function barHTML(b, j) {
    return '<div class="ho-bar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + b.pct + '" aria-label="' + esc(t(b.phase === 'official' ? 'pgOff' : 'pgPrev')) + '"><i style="width:' + b.pct + '%"></i></div>' +
      '<p class="ho-clock"><b id="hoClock">' + clock(b.sec) + '</b><span id="hoAbout">' + esc(aboutOf(b, j)) + '</span></p>';
  }
  /* one big button that does both: the text is copied by the tap that opens the assistant. Without its address, or while ours is not here
     yet, the two buttons (taps) or a button that waits. */
  function goBtn(txt) { return !H.open ? taps(txt, 'pgAgain') : !txt ? btn('open', t('pgGo'), 'ld-btn--primary', '', {off: true}) : '<a class="ld-btn ld-btn--block ld-btn--primary" data-ho="open" href="' + esc(H.open) + '" target="_blank" rel="noopener"><span>' + esc(t('pgGo')) + '</span></a>'; }
  function goPart(j) { return goBtn(ST.url && textOf(j)) + msg() + (H.open ? '<p class="ho-fine ho-near ho-paste">' + (ST.copied ? TICK : '') + '<span>' + esc(t(ST.copied ? 'hoCopied' : 'pgGoS')) + '</span></p>' : ''); }
  /* 30 Dec 2026: nothing goes on until the person does something. So nothing here moves: no clock, no spinner, no "a little longer" */
  function stopHTML(j, b) {
    if (!b.stopped) return lead('pgOpened') + '<p class="ho-sub">' + esc(tidy(j.title)) + '</p>' + goPart(j) + picsHTML(pics(j)) + (b.phase === 'official' ? '' : freshBtn(j)) + delBtn();
    if (b.phase === 'official' && C.capOf(b.why)) return capHTML(j, b);
    var l = b.phase === 'official' && shots(j).length ? shots(j) : pics(j), q = C.timeOf(b.quiet, L, true);
    return lead(C.headOf(b)) + '<p class="ho-sub">' + esc(tidy(j.title)) + '</p>' + '<div class="ho-quiet ho-stop" role="status">' + (b.why ? '<p class="ho-then"><small>' + esc(t('pgWhy')) + '</small> ' + esc(C.whySay(b.why, L)) + '</p>' : '<p class="ho-then">' + esc(b.quiet ? t('pgSilent', {t: q}) : t('pgNoWhy')) + '</p>') + lastLine(b) + '</div>' + goPart(j) +
      (l.length ? '<section class="ho-sofar"><h2>' + esc(t('pgHere')) + '</h2>' + picsHTML(l) + '</section>' : '') + (b.phase === 'official' ? '' : freshBtn(j)) + delBtn();
  }
  /* 31 Dec 2026: the clips that are here. A tap plays one */
  function clipsHTML(j) { var l = (j.clips || []).filter(function (c) { return c.url; }), st = shots(j), ps = j.parts;
    if (ps) l = l.filter(function (c) { return ps.passed.indexOf(c.n) >= 0; });      /* a talking video: only the parts that passed their check; every one begins with the person, still-1 */
    var say = !ps ? '' : (ps.told && ps.secs ? '<p class="ho-fine">' + esc(t(ps.of > 1 ? 'ptPlan' : 'ptPlan1', {a: ps.of, s: ps.secs.join(' + ')})) + '</p>' : '') + (ps.ok ? '<p class="ho-fine">' + esc(t('ptOk', {d: ps.ok, a: ps.of})) + '</p>' : '') + ps.bad.map(function (i) { return '<p class="ho-fine">' + esc(t('ptBad', {i: i})) + '</p>'; }).join('');
    return l.length || say ? '<section class="ho-sofar"><h2>' + esc(t(ps ? 'ptT' : 'gnClips')) + '</h2>' + say + '<div class="ho-pics ho-clips">' + l.map(function (c) { var f = st.filter(function (x) { return x.name.replace(/\.\w+$/, '') === 'still-' + (ps ? 1 : c.n); })[0]; return '<a' + (f ? '' : ' class="ho-clip0"') + ' href="' + esc(c.url) + '" target="_blank" rel="noopener" aria-label="' + esc(t(ps ? 'ptPlay' : 'gnClip', {i: c.n})) + '">' + (f ? '<img alt="" loading="lazy" src="' + esc(f.url) + '">' : '<b class="ho-n" aria-hidden="true">' + c.n + '</b>') + '</a>'; }).join('') + '</div></section>' : ''; }
  /* the limit of six in one request is no "has stopped": what it is, what is safe, and the one next step */
  /* 1 Jan 2027: the round that is being made: at most six clips in one request, so that is a real bar. Only clips that are here move it */
  function roundHTML(j, b) {
    var n = (j.sec || {}).clips || 0, d = Math.min((j.clips || []).length, n), m = C.GEN, r = Math.min(Math.ceil(n / m), Math.floor(d / m) + 1), size = Math.min(m, n - (r - 1) * m), in1 = Math.min(size, d - (r - 1) * m); if (b.phase !== 'official' || !n || !j.sec) return '';
    return '<div class="cs-usr ho-round" role="status"><span><b>' + esc(t('rndT', {r: r, a: Math.ceil(n / m)})) + '</b><b>' + esc(t('rndN', {d: in1, m: size})) + '</b></span><span class="cs-aib"><i style="width:' + Math.round(in1 / size * 100) + '%"></i></span></div>';
  }
  function capHTML(j, b) {
    var kind = C.capOf(b.why), wk = kind === 'week', hr = kind === 'hour', own = hr && /\s\S+\s/.test(b.why) && !/_limit/.test(b.why), x = j.sec && j.sec.six, d = (j.clips || []).length, a = x ? x.moves : 0;
    return lead(wk && !b.wait ? 'gnWL' : hr && !b.wait ? 'gnHL' : C.headOf(b), {m: C.GEN}) + '<p class="ho-sub">' + esc(tidy(j.title)) + '</p><div class="ho-quiet ho-stop" role="status"><p class="ho-then">' + (own ? '<small>' + esc(t('pgWhy')) + '</small> ' + esc(b.why) : esc(t(wk ? 'gnWS' : hr ? 'gnHS' : 'gnPlan'))) + '</p>' + (b.wait && b.back ? '<div class="ho-tk"><small>' + esc(t(wk ? 'tkTill' : 'tkTillH')) + '</small>' + C.timerHTML(b.back) + '</div>' : '') + (d ? '<p class="ho-then">' + esc(t('gnHere', {d: d, a: Math.max(a, d, b.of || 0)})) + '</p>' : '') + lastLine(b) + '</div>' +
      (b.wait ? '<p class="ho-then">' + esc((wk ? t('gnWN') + ' ' : '') + t('gnHN')) + '</p>' : '<p class="ho-then">' + esc(t(hr || wk ? 'gnHG' : 'gnNext')) + '</p>' + goPart(j)) + clipsHTML(j) + delBtn();
  }
  function makeHTML(j) {
    var b = bar(j) || {}; b.mute = mute(j) || b.phase === 'official' && !!j.parts; /* 31 Dec 2026: the words are spoken inside the clips: no step "Speaking the text" */ if (j.state === 'approved' && b.on && !b.told && AXP(j)) return AXP(j).make(j, b, axParts(j)); if (b.wait) return capHTML(j, b); if (b.stopped || b.opened) return stopHTML(j, b);
    if (b.told) return lead(C.headOf(b)) + '<p class="ho-sub">' + esc(tidy(j.title)) + '</p>' + (b.silent ? '<div class="ho-quiet ho-stop" role="status">' + lastLine(b) + '</div>' : barHTML(b, j) + lastLine(b)) + (b.silent ? goPart(j) : '<p class="ho-next">' + esc(t('pgAway')) + '</p>' + msg() + '<details class="ho-more"><summary>' + esc(t('toldNo')) + '</summary>' + goPart(j).replace(msg(), '') + '</details>') + picsHTML(b.phase === 'official' && shots(j).length ? shots(j) : pics(j)) + (b.phase === 'official' ? '' : freshBtn(j)) + delBtn();
    /* 29 Dec 2026 (evening): the pictures are here before the video is: they show at once */
    var l = b.phase === 'official' ? [] : shots(j).length ? shots(j) : pics(j);      /* 31 Dec 2026: the collage and the source card among them looked like wrong pictures */
    var rd = b.phase === 'official' ? redo(j) : null;      /* what the assistant found and the person said yes to */
    return lead(b.silent ? 'pgNews' : b.phase === 'official' ? 'pgOff' : 'pgPrev') + '<p class="ho-sub">' + esc(tidy(j.title)) + '</p>' + (rd && rd.by && rd.note ? '<p class="ho-then">' + esc(t('ryFound', {x: rd.note})) + '</p>' : '') + (b.silent ? '<div class="ho-quiet ho-stop" role="status">' + lastLine(b) + (b.back ? '<p class="ho-then">' + esc(t('pgTill', {t: C.hmOf(b.back, L, now())})) + '</p>' : '') + '</div>' : barHTML(b, j) + roundHTML(j, b)) + (b.phase === 'official' || !W.StudioMe ? '' : W.StudioMe.offerHTML()) + stepsHTML(b) +
      (b.silent ? '' : lastLine(b)) + '<p class="ho-next">' + esc(t('pgAway')) + '</p>' + msg() + (b.phase === 'official' ? '' : textLine(j)) + (l.length ? '<section class="ho-sofar"><h2>' + esc(t('pgPics')) + '</h2>' + picsHTML(l) + '</section>' : '') + (b.phase === 'official' ? '' : freshBtn(j)) + clipsHTML(j) + delBtn();
  }

  /* sent back: the assistant thinks that it is done, so it has to be told. The video from before stays in reach until the new one is here */
  function againHTML(j) {
    var old = film(j, 'official'), r = redo(j);
    return lead('rdLead') + '<p class="ho-sub">' + esc(r.why.filter(function (k) { return k !== 'other' || !r.note; }).map(function (k) { return t('rd_' + k); }).concat(r.note ? [r.note] : []).join(' · ')) + '</p>' + hand(j, 'hoJ3o') + '<p class="ho-fine">' + esc(t(j.parts ? 'rdParts' : 'rdKeep')) + '</p>' +
      (old ? '<details class="ho-more"><summary>' + esc(t('rdOld')) + '</summary>' + video(old).replace('class="ho-vid"', 'class="ho-vid ho-old"') + btn('save', t('hoSave'), 'ld-btn--glass') + '</details>' : '') + delBtn();
  }
  function goHTML(j) {
    if (redo(j)) return againHTML(j);
    return lead('pvOkT') + '<p class="ho-sub">' + esc(t(j.approved_by === 'always' ? 'pvOkAl' : 'pvOkS')) + '</p>' + hand(j, 'hoJ3o') + picsHTML(pics(j)) + delBtn();
  }
  /* 30 Dec 2026: a preview that is made once more ("Make it 15 seconds", "Change something"). The assistant has this video already and looks
     in by itself, so nobody has to paste anything; only when it does not come for seven minutes is there a button to tell it. */
  function changedHTML(j) {
    var x = C.changeOf(j), l = (x.short ? [t('chShort', {s: x.short})] : []).concat((x.why || []).filter(function (k) { return k !== 'other' || !x.note; }).map(function (k) { return why(k, true); }), x.note ? [x.note] : []);
    return lead('chLead') + '<p class="ho-sub">' + esc(l.join(' · ')) + '</p>' + hand(j, 'hoJ3v') + '<p class="ho-fine">' + esc(t('chFree')) + '</p>' + delBtn();
  }
  function why(k, prev) { return k === 'pics' ? t('chPics') : k === 'voice' ? t('chVoice') : k === 'broll' ? t('chRoll') : C.AGAIN.tune.indexOf(k) >= 0 ? t('vo_' + k) : t(prev && k === 'look' ? 'chLook' : 'rd_' + k); }
  function textOf(j) { return j && !ST.join && j.state === 'official_ready' ? (ST.wish ? ST.wish === 'edit' : !!C.editOf(j, now())) ? C.editSay(L, ST.url) : C.lookSay(L, ST.url) : ST.join ? (ST.url ? C.passSay(L, ST.url, false) : '') : j && j.state === 'approved' ? C.goSay(L, ST.url, !!redo(j)) : j && j.state === 'working' && !(bar(j) || {}).opened ? C.onSay(L, ST.url) : C.passSay(L, ST.url, true); }
  /* the one thing to do whenever the assistant has to hear something: one button, three short lines */
  function hand(j, last) { return H.open ? handHTML(j, 'hoCO', last) : taps(textOf(j)) + msg() + '<p class="ho-then">' + esc(t('hoThen')) + '</p><p class="ho-text" aria-label="' + esc(t('hoCopy')) + '">' + esc(textOf(j)) + '</p>'; }
  function sendHTML(j) {
    if (ST.join) return joinHTML();
    return lead('hoLeadJob') + '<p class="ho-sub">' + esc(t('hoSub')) + '</p>' + hand(j, 'hoJ3v') + (W.StudioMe ? W.StudioMe.placeNote(j) : '') + (ST.line && ST.line.state !== 'off' ? '' : getHTML()) +
      '<details class="ho-more"><summary>' + esc(t('hoMore')) + '</summary><p class="ho-fine">' + esc(t('hoFine')) + '</p>' + (H.open ? otherBtn(textOf(j)) : '') + delBtn() + '</details>';
  }
  /* nobody has it yet: where to get it, and the owner's invite code */
  function getHTML() {
    /* 31 Dec 2026: folded: who has it already needs none of this */
    return H.get ? '<details class="ho-more"' + (ST.coded ? ' open' : '') + '><summary>' + esc(t('hoGet')) + '</summary><a class="ld-btn ld-btn--block ld-btn--glass ho-get" href="' + esc(H.get) + '" data-ho="get" target="_blank" rel="noopener"><span>' + esc(t('hoGet')) + ' ›</span></a>' + (H.code ? btn('code', t(ST.coded ? 'hoCodeOk' : 'hoCodeGo', {c: H.code}), 'ld-btn--glass ho-code', '', {tick: ST.coded}) + '<p class="ho-fine">' + esc(t('hoCode', {c: H.code})) + '</p>' : '') + '</details>' : '';
  }
  /* one button that copies the sentence and opens the assistant, then what is left to do, in three short lines */
  function handHTML(j, label, last) {
    var x = textOf(j);
    return (x ? '<a class="ld-btn ld-btn--block ld-btn--primary" data-ho="open" href="' + esc(H.open) + '" target="_blank" rel="noopener"><span>' + esc(t(label)) + '</span></a>' : btn('open', t(label), 'ld-btn--primary', '', {off: true})) + msg() +
      '<ol class="ho-3">' + ['hoJ1', 'hoJ2', last].map(function (k, i) { var ok = ST.went && !i; return '<li' + (ok ? ' class="is-ok"' : '') + '><b class="ho-n" aria-hidden="true">' + (ok ? TICK : i + 1) + '</b><span>' + esc(t(k)) + '</span></li>'; }).join('') + '</ol>' +
      (ST.went ? '<p class="ho-state ho-went" role="status"><span>' + esc(t('hoWait')) + '</span></p>' : '');
  }
  function otherBtn(x) { return '<button type="button" class="st-quiet ho-other" data-ho="copy"' + (x ? '' : ' disabled') + '>' + esc(t(ST.copied ? 'hoCopied' : 'hoOtherGo')) + '</button>'; }
  /* connect: one button, then what is left to do over there, in three short lines. Nothing moves before the tap. */
  function joinHTML() {
    var h = lead('hoLeadJoin') + '<p class="ho-sub">' + esc(t(ST.why ? 'hpWhy' : 'hoSubJoin')) + '</p>', x = textOf();
    if (ST.joined) return h + '<p class="ho-state is-done" role="status">' + TICK + '<span>' + esc(t('hoJoined')) + '</span></p>' + (ST.why ? '' : CN.alHTML());
    return h + (H.open ? handHTML(null, 'hoAdd', 'hoJ3') : taps(x) + msg()) + getHTML() + '<p class="ho-fine">' + esc(t('hoFineJoin')) + '</p>' + (PL() ? '<p class="ho-fine">' + esc(t('lmJoin')) + ' <button type="button" class="wk-go" data-h="plan">' + esc(t('lmT')) + ' ›</button></p>' : '') + (H.open ? otherBtn(x) : '');
  }
  function html() {
    /* a finished video (studio/ai-shelf.js): its picture stands there while the video comes */
    if (ST.step === 'busy' && ST.ready) return '<div class="ho-vid ho-pre"' + (ST.poster ? ' style="background-image:url(&quot;' + esc(ST.poster) + '&quot;)"' : '') + '>' + SPIN + '</div>';
    if (ST.step === 'busy') return (ST.had0 ? '' : lead(ST.join ? 'hoLeadJoin' : 'hoLeadJob')) + '<p class="ho-state" role="status">' + SPIN + '<span>' + esc(t('hoBusy')) + '</span></p>';
    if (ST.step === 'fail' && ST.gone) return '<p class="cx-lead ho-lead" role="status">' + esc(ST.err) + '</p>';      /* only that: nobody is making it any more */
    if (ST.step === 'fail') return lead(ST.join ? 'hoLeadJoin' : 'hoLeadJob') + '<p class="cx-msg is-on" role="status">' + esc(ST.err) + '</p>' + btn('again', t('hoAgain'), 'ld-btn--primary');
    var j = job(); return {send: sendHTML, make: makeHTML, prev: prevHTML, go: goHTML, again: changedHTML, done: doneHTML}[view(j)](j);
  }
  /* what the page shows, in one line: the same line is not drawn again (a playing video keeps playing, a folded part stays open) */
  function keyOf(j) {
    if (ST.step !== 'ready') return ST.step + ST.err; var v = view(j), b = v === 'make' ? bar(j) : null;
    return [v, j ? (j.clips || []).length : 0, W.StudioMe && v === 'make' ? W.StudioMe.offerKey() : '', j && j.payload && j.payload.place === '' ? 'np' : '', ST.joined, ST.copied, ST.went, ST.line ? ST.line.state + (ST.line.state === 'soon' ? Math.round(ST.line.sec / 15) : '') : '', ST.sure, ST.sure2, ST.msg, ST.busy, ST.url, v === 'prev' || ST.joined ? CN.alKey() : '', v === 'prev' && PL() ? PL().key() + JSON.stringify(j.sec || '') + (ST.can.again ? 'c' : '') : '', files(j).map(function (f) { return f.path || f.name; }).join(), j ? JSON.stringify(j.reports || {}) : '', b ? [b.told, b.stage, b.done, b.of, b.stopped, b.opened, b.wait, b.silent, b.last, b.why, b.stopped && C.timeOf(b.quiet, L, true)].join() : '', v === 'go' || v === 'again' ? [!!redo(j)].join() : '', ST.can.redo ? 'r' : '', ST.orig ? 'o' : '', v === 'done' && j && C.editOf(j, now()) ? C.editNews(C.editOf(j, now()), L, now()).head : '', v === 'prev' && j ? (RV ? RV.sigTextStored() : '') + (retried(j) ? 'rt' : '') : ''].join('|');
  }
  function paint(keep) {
    var b = body(); if (!b || !ST) return; var j = job(), k = keyOf(j); if (keep && b.__k === k) return tock();
    var act = D.activeElement && b.contains(D.activeElement) ? D.activeElement.getAttribute('data-ho') || D.activeElement.getAttribute('data-al') : '', state = ST.step !== 'ready' ? ST.step : ST.join ? (ST.joined ? 'joined' : 'join') : view(j);
    /* only the small things changed (a word, a tick): the video on the page stays the same one and goes on playing */
    var old = b.querySelector('.ho-vid[src]'), src = old && old.getAttribute('src'), same = b.getAttribute('data-state') === state;
    b.innerHTML = '<div class="cx ho ho--' + state + '">' + (ST.step === 'ready' && !ST.join ? pathHTML(j) : '') + html() + '</div>'; b.__k = k; b.setAttribute('data-state', state);
    if (old && same) { var nv = b.querySelector('.ho-vid[src]'); if (nv && nv.getAttribute('src') === src) { var on = !old.paused, tm = old.currentTime; nv.replaceWith(old); if (on) try { old.currentTime = tm; var p = old.play(); if (p && p.catch) p.catch(function () { }); } catch (e) { } } }
    if (!same) b.scrollTop = 0;
    var h = P.get(PID), ht = h && h.querySelector('.st-pg-t'), title = state === 'send' || state === 'go' || state === 'again' || state === 'fail' && !ST.gone ? t('hoT') : state === 'join' || state === 'joined' ? t('hoAdd') : state === 'busy' && !ST.ready ? t(ST.had0 ? 'hoDoneT' : 'hoT') : t('hoDoneT'); if (ht && ht.textContent !== title) { ht.textContent = title; h.setAttribute('aria-label', title); }
    if (act) { var f = b.querySelector('[data-ho="' + act + '"],[data-al="' + act + '"]'); if (f) try { f.focus({preventScroll: true}); } catch (e) { } }
    clearInterval(tockT); if (state === 'make') tockT = setInterval(tock, 1000);
  }
  /* once a second: the clock and the bar move, nothing else is drawn */
  function tock() {
    var b = body(), j = job(), x = ST && ST.step === 'ready' && j ? bar(j) : null, c = D.getElementById('hoClock'); if (!b || !x) return; if (!c ? b.__k !== keyOf(j) : x.stopped || x.opened || x.wait || x.silent) { paint(); return address(); } if (!x.on || !c) return;
    c.textContent = clock(x.sec); D.getElementById('hoAbout').textContent = aboutOf(x, j); var g = b.querySelector('.ho-bar'); g.firstChild.style.width = x.pct + '%'; g.setAttribute('aria-valuenow', x.pct);
  }

  /* ---------- the server ---------- */
  function tidy(x) { return W.StudioShelf && W.StudioShelf.tidy ? W.StudioShelf.tidy(x) : String(x || ''); }
  function gate(e) { var m = String(e && e.message || ''); if ((m === 'members_only' || m === 'sign_in') && W.StudioMember) { W.StudioMember.sheet('ai'); return true; } return false; }
  function start() {
    var me = ST; me.step = 'busy'; me.err = ''; paint();
    /* 30 Dec 2026 (Emmanuel: "One tap inside LOWiSPIKE to connect ... No copying links"): the address in the sentence is this person's own,
       good for one connection, and giving it away is the Yes. The page is there at once; the button waits for the address (a moment). */
    if (me.join) { me.step = 'ready'; me.since = Date.now(); paint(); tick(); }
    (me.join ? CN.call({action: 'pass_open'}) : (me.job ? Promise.resolve(me.job) : me.make())
      .then(function (id) { if (!id) throw new Error('fail'); me.job = String(id); return CN.call({action: 'pass_open', job: me.job}); }))
      .then(function (j) {
        if (ST !== me) return;
        if (!j || !j.url) throw new Error('fail');
        me.url = j.url; if (me.join) return paint(true); me.step = 'ready'; me.since = Date.now(); paint(); tick();
      }).catch(function (e) {
        if (ST !== me) return; var m = String(e && e.message || '');
        if (gate(e)) return P.close(PID);
        me.step = 'fail'; me.err = t(m === 'full' ? 'hoFull' : m === 'limit' ? 'hoLimit' : 'hoFail'); paint();
      });
  }
  /* the address for the button "copy again" where the page came without one (a video opened later): fetched before the tap, so Copy works at
     once. It is the same address the assistant has already (the server gives every job one for its whole life). */
  function address() {
    var me = ST, j = job(); if (!me || me.url || me.asking || !j) return; var v = view(j), b = bar(j); if (!(v === 'go' || v === 'done' && canRedo(j) && me.can.look || v === 'again' || me.review || (v === 'make' && b && (b.stopped || b.opened || b.told)))) return;
    me.asking = true; CN.call({action: 'pass_open', job: me.job}).then(function (r) { me.asking = false; if (ST !== me || !r || !r.url) return; me.url = r.url; if (me.rySoon) { me.rySoon = false; me.msg = ''; } paint(true); askPaint(true); }, function (e) { me.asking = false; if (ST === me && (v !== 'done' || me.rySoon)) { me.rySoon = false; me.msg = t(String(e && e.message) === 'limit' ? 'hoLimit' : 'hoFail'); paint(true); } });
  }
  /* 31 Dec 2026: the tap that opens the assistant is written down, so every page knows it. The phone leaves the app at that moment: when the
     server did not get it, it is said again with the next look */
  function toldIt(on) {
    var j = job(), me = ST; if (!j || me.join || !/^(queued|working|approved)$/.test(j.state)) return; var b = bar(j); if (on && b && b.on && !b.told && !b.stopped && !b.silent) return;
    me.sentAt = on ? new Date(now()).toISOString() : ''; me.sentOf = j.id + j.state; mark(j); CN.call({action: 'job_sent', id: j.id, on: !!on}).then(function () { if (W.StudioShelf) W.StudioShelf.load(true); }, function () { });
  }
  function mark(j) { j.reports = Object.assign({}, j.reports); if (ST.sentAt) j.reports.sent = ST.sentAt; else delete j.reports.sent; }
  function took(r) { ST.jobs = r.jobs; took2(r); var j = job(), at = ST.sentAt; if (j && ST.lookAt) { if (j.state !== 'official_ready') ST.lookAt = ''; else if (!C.reviewOf(j, now()) && !ST.lookAsk) { ST.lookAsk = true; lookSet(true); } } if (j && ST.editAt) { var eo = C.editLive(j, now()); if (j.state !== 'official_ready' || eo && eo.done) ST.editAt = ''; else if (!eo && !ST.editAsk) { ST.editAsk = true; editSet(true); } } if (at && j && ST.sentOf === j.id + j.state && !(Date.parse((j.reports || {}).sent) > Date.parse(at) - 60000)) { mark(j); CN.call({action: 'job_sent', id: j.id, on: true}).then(null, function () { }); } }
  function took2(r) { ST.line = r.line || null; if (r.can) ST.can = r.can; if (r.expect) ST.expect = r.expect; if (r.now) { var d = Date.parse(r.now) - Date.now(); ST.skew = isFinite(d) && Math.abs(d) > 3000 ? d : 0; } }
  /* look again while the page is open and on screen; after half an hour only when the person comes back to it. A preview is looked at
     more calmly: the next one can only come after a talk in the chat. */
  function tick() {
    clearTimeout(pollT); var me = ST; if (!me || me.step !== 'ready') return;
    var look = me.join ? CN.links(true).then(function (n) { if (ST !== me) return; if (me.had == null) me.had = n; else if (n > me.had && !me.joined) { me.joined = true; if (me.onJoin) try { me.onJoin(); } catch (e) { } } })
      : CN.jobList().then(function (r) { if (ST !== me || !r.ok) return; took(r); me.asked = true; });
    look.then(function () {
      if (ST !== me) return; var j = job(), v = j ? view(j) : '';
      if (!me.join && me.asked && !j) { me.step = 'fail'; me.gone = true; me.err = t('hoGone'); return paint(); }
      paint(true); address(); if (j && (v === 'done' || v === 'prev')) { keepFile(); seen(j); }
      if (me.joined || v === 'done' && !C.reviewOf(j, now()) && !C.editOf(j, now())) return;
      if (D.hidden || Date.now() - me.since > LONG) return;
      pollT = setTimeout(tick, v === 'prev' ? EVERY * 4 : EVERY);
    }, function () { if (ST === me && !D.hidden) pollT = setTimeout(tick, EVERY * 2); });
  }
  /* it was seen here: the note "your video is ready" (video-ready.js) has nothing left to say about it */
  function seen(j) { if (W.LowiVideoReady) W.LowiVideoReady.told(j.id, j.state === 'preview_ready' ? 'preview' : 'official'); var c = C.editedOf(j); if (c && W.LowiVideoReady) W.LowiVideoReady.told(j.id, 'edited' + Date.parse(c.at)); }
  D.addEventListener('visibilitychange', function () { if (!D.hidden && ST && ST.step === 'ready') { ST.since = Date.now(); tick(); } });

  /* the person tapped a play button: it plays. Where a phone refuses that (sound without a fresh tap), its own play button stands there */
  function play() { var b = body(), v = ST && b && b.querySelector('video'); if (v && v.play) try { var p = v.play(); if (p && p.catch) p.catch(function () { }); } catch (e) { } }
  /* the finished file is fetched as soon as it is on the page: a phone opens its Send sheet only right after the tap, not after a download */
  /* which file this is: a video that was made again has the same name as the one before it */
  function fkey(f) { var j = job(); return (f.path || f.name) + '|' + (j && j.official_at || '') + (f.of === 'edited' ? '|' + ((C.editedOf(j) || {}).at || '') : ''); }
  function keepFile() { var me = ST, f = file(job()), k = f && fkey(f); if (!f || me.blobOf === k || me.getting) return; me.getting = true; CN.fileBlob(f.url).then(function (b) { me.getting = false; me.blob = b; me.blobOf = k; }, function () { me.getting = false; }); }
  function fileOf(f) { return ST.blob && ST.blobOf === fkey(f) ? Promise.resolve(ST.blob) : CN.fileBlob(f.url); }
  function asFile(b, f) { return new File([b], f.name || (f.kind === 'video' ? 'lowispike.mp4' : 'lowispike.jpg'), {type: b.type || (f.kind === 'video' ? 'video/mp4' : 'image/jpeg')}); }
  /* a phone has no download folder people know: its own sheet has "Save Video"; a computer downloads the file */
  function phone() { try { return W.matchMedia('(pointer: coarse)').matches && canShare() && !!navigator.canShare; } catch (e) { return false; } }

  /* ---------- taps ---------- */
  function say(m) { if (!ST) return; ST.msg = m; var e = D.getElementById('hoMsg'); if (e) { e.textContent = m; e.classList.toggle('is-on', !!m); } }
  function copy() {
    var me = ST, x = textOf(job()); S.copy(x).then(function (ok) {
      if (ST !== me) return; me.copied = !!ok; if (ok) me.coded = false; me.msg = ok ? '' : t('hoCopyNo'); paint(true); clearTimeout(copyT);
      if (ok) copyT = setTimeout(function () { if (ST === me && me.copied) { me.copied = false; paint(true); } }, 4000);
    });
  }
  /* ---- open the installed app ---- a browser tab and Android hand the link to the app by themselves. In the iPhone's Home Screen app
     the tap goes to the app's own address; when nothing takes it within 2.5 s the page says so and the next tap is the plain link. */
  function homeApp() {
    var n = navigator, on = function (w) { try { return w.navigator.standalone === true || !!(w.matchMedia && w.matchMedia('(display-mode: standalone)').matches); } catch (e) { return false; } };
    return (/iPhone|iPad|iPod/.test(n.userAgent || '') || (n.platform === 'MacIntel' && n.maxTouchPoints > 1)) && (on(W) || on(W.top));
  }
  var webUntil = 0;
  function go(u) { try { W.top.location.href = u; } catch (e) { W.location.href = u; } }
  function openApp(e, failed) {
    if (!H.app || !homeApp()) return;
    if (Date.now() < webUntil) { webUntil = 0; return; }
    e.preventDefault(); var me = ST, left = D.visibilityState === 'hidden', off = function () { if (D.visibilityState === 'hidden') left = true; };
    D.addEventListener('visibilitychange', off); api._go(H.app);
    setTimeout(function () { D.removeEventListener('visibilitychange', off); if (left || D.visibilityState === 'hidden' || ST !== me) return; webUntil = Date.now() + 30000; if (me && me.sentAt) toldIt(false); if (failed) return failed(); if (!me) return S.toast(t('hoNoApp')); me.msg = t('hoNoApp'); paint(true); }, 2500);
  }
  /* 1 Jan 2027, night ("they don't actually understand that they have copied something, because [the assistant] opens"): every button that
     copies something for the assistant comes here. First the page "Copied! Now paste it" (../copied.js), and only its button opens the
     assistant. o: {talk: true} when the answer over there is a question, onOpen() once it is opened the first time */
  function give(e, text, o) {
    if (e && e.preventDefault) e.preventDefault(); o = o || {};
    return W.LowiCopied.show({text: text + '\n' + C.bigSay(L), n: H.name, lang: L, href: H.open, get: H.get, code: H.code, talk: o.talk === true, copy: S.copy, open: openApp, onOpen: o.onOpen, onSent: o.onSent,
      put: function (h) { var el = P.get(GV), b = el && el.querySelector('.st-pg-b'); if (b) { b.innerHTML = h; el.scrollTop = 0; } else P.push(GV, {title: '', html: h, tray: true, cls: 'cpd-page', onClose: W.LowiCopied.gone}); }, close: function () { P.close(GV); }});
  }
  function copyCode() {
    var me = ST; S.copy(H.code).then(function (ok) { if (ST !== me) return; me.coded = !!ok; if (ok) me.copied = false; me.msg = ok ? '' : t('hoCopyNo'); paint(true); });
  }
  function share() { var me = ST; try { navigator.share({text: textOf(job())}).then(function () { }, function (e) { if (ST === me && e && e.name !== 'AbortError') copy(); }); } catch (e) { copy(); } }
  function file(j) { return C.editedOf(j) && !ST.orig && film(j, 'edited') || film(j, 'official') || film(j, 'preview') || film(j) || files(j)[0] || null; }
  function save() {
    var f = file(job()); if (!f) return say(t('hoGone'));
    var me = ST;
    fileOf(f).then(function (b) {
      var fl = asFile(b, f); if (phone() && navigator.canShare({files: [fl]})) return navigator.share({files: [fl]}).catch(function (e) { if (e && e.name === 'AbortError') return; if (ST === me) { me.blob = b; me.blobOf = fkey(f); say(t('hoTapAgain')); } });
      var a = D.createElement('a'), u = URL.createObjectURL(b); a.href = u; a.download = f.name || (f.kind === 'video' ? 'lowispike.mp4' : 'lowispike.jpg'); D.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(u); }, 60000);
    }, function () { say(t('hoGone')); });
  }
  /* 30 Dec 2026: a silent video that came without text. Its text goes on with the Studio's own tool: the video lies there as one piece,
     the text is on it already and can be moved, made bigger, changed. The same video is never put there twice. */
  function mute(j) { return !!(j && j.payload && j.payload.format === 'text'); }
  function clean(j) { return mute(j) && j.payload.burn === false && !!(W.StudioVM && W.StudioVM.whole && W.StudioHome && W.StudioHome.part) && !!film(j, 'official'); }
  function TX(k) { var R = W.StudioRemixCore; return R ? R.t(k, L) : t('hoSave'); }
  var TKEY = 'lowi.studio.ho.text.v1';
  function text(j) {
    var f = j && film(j, 'official'), me = ST, V = W.StudioVM, had = {}, r, k = j && j.id + (((j.reports || {}).redo || {}).n ? ':' + j.reports.redo.n : ''); if (!f || !clean(j) || text.on) return; text.on = true;
    try { had = JSON.parse(localStorage.getItem(TKEY) || '{}') || {}; } catch (e) { }
    if (me) { me.busy = 'text'; me.msg = ''; paint(true); } r = j.reports || {}; var say0 = (r.official || {}).words || (r.preview || {}).words || j.payload.words || '';
    var end = function (ok) { text.on = false; if (ST === me && me) { me.busy = ''; me.msg = ok ? '' : t('hoGone'); paint(true); } else if (!ok && S.toast) S.toast(t('hoGone')); };
    return V.ready().then(function () {
      if (had[k] && V.roll(had[k])) return V.pick(had[k]);
      return CN.fileBlob(f.url).then(function (b) { return V.whole(new File([b], tidy(j.title || 'video').slice(0, 40) + '.mp4', {type: 'video/mp4'}), say0); }).then(function (id) { had[k] = id; try { localStorage.setItem(TKEY, JSON.stringify(had)); } catch (e) { } });
    }).then(function () { end(true); W.StudioHome.part(0); }, function () { end(false); });
  }
  function drop(b, f) { var a = D.createElement('a'), u = URL.createObjectURL(b); a.href = u; a.download = f.name || 'lowispike.jpg'; D.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(u); }, 60000); }
  function savePics() {
    var me = ST, l = shots(job()); if (!l.length || me.busy) return; var k = l.map(function (f) { return f.path || f.name; }).join(); me.busy = 'pics'; me.msg = ''; paint(true);
    (me.picsOf === k ? Promise.resolve(me.picsB) : Promise.all(l.map(function (f) { return CN.fileBlob(f.url); }))).then(function (bs) {
      if (ST !== me) return; me.busy = ''; me.picsB = bs; me.picsOf = k; paint(true); var fl = bs.map(function (b, i) { return asFile(b, l[i]); });
      if (phone() && navigator.canShare({files: fl})) return navigator.share({files: fl}).catch(function (e) { if (ST === me && e && e.name !== 'AbortError') say(t('hoTapAgain')); });
      bs.reduce(function (p, b, i) { return p.then(function () { drop(b, l[i]); return new Promise(function (ok) { setTimeout(ok, 250); }); }); }, Promise.resolve());
    }, function () { if (ST !== me) return; me.busy = ''; me.msg = t('hoGone'); paint(true); });
  }
  /* posting is the person's own tap, through the phone's Send sheet; only then is the job marked as posted */
  function post() {
    var j = job(), f = file(j), me = ST; if (!f) return say(t('hoGone'));
    if (!canShare()) return save();
    fileOf(f).then(function (b) {
      me.blob = b; me.blobOf = fkey(f); var fl = asFile(b, f);
      return navigator.canShare && navigator.canShare({files: [fl]}) ? navigator.share({files: [fl], title: tidy(j.title)}) : navigator.share({title: tidy(j.title), url: f.url});
    }).then(function () { if (ST === me) CN.call({action: 'job_posted', id: j.id}).then(function () { }, function () { }); }, function (e) { if (ST === me && e && e.name !== 'AbortError') say(t(e.name === 'NotAllowedError' ? 'hoTapAgain' : 'hoFail')); });
  }
  /* the person's Yes to the preview: the last thing they have to do. The answer says whether the assistant is looking right now */
  /* how: yes (as it stands), loop (only the best 15 s move), all (every picture moves); sure: they were told that it goes over the week */
  function yes(how, sure) {
    var me = ST, j = job(), b; if (!j || me.busy) return;
    clearTimeout(sure2T); me.sure2 = ''; me.busy = 'yes'; me.msg = ''; paint(true);
    b = {action: 'job_approve', id: j.id}; if (PL() && me.can.plan) { b.sure = sure === true; if (how === 'loop') b.loop = C.PLAN.sec; if (how === 'six') b.loop = j.sec.six.one; if (how === 'all') b.loop = 0; }
    CN.call(b).then(function (r) {
      if (ST !== me) return; me.busy = ''; me.went = false; me.copied = false; j.state = r.state || 'approved'; if (!j.approved_at) j.approved_at = new Date(now()).toISOString();
      /* the approved set flows into the saved style: these pictures, as they stand, are the ones that were kept */
      if (RV) { RV.sigSave(RV.sigAdd(RV.sigLoad(), shots(j).map(function (f) { return f.name; }), [])); }
      me.since = Date.now(); paint(); address(); tick();
    }, function (e) { if (ST !== me) return; me.busy = ''; if (e && e.body && e.body.plan && PL()) PL().took(e.body.plan, e.body.now); if (!over(e) && !gate(e)) me.msg = String(e && e.message) === 'one_render' && AXP(j) ? AXP(j).word('busyT') : t('hoFail'); paint(true); tick(); });
  }
  /* 1 Jan 2027: the render cannot be finished, the person takes the pictures with a slow zoom */
  function simple() { var me = ST, j = job(); if (!j || me.busy) return; me.busy = 'yes'; paint(true); CN.call({action: 'job_simple', id: j.id}).then(function () { if (ST !== me) return; me.busy = ''; me.went = me.copied = false; j.payload = Object.assign({}, j.payload, {way: 'zoom'}); j.progress = null; j.official_started_at = null; j.approved_at = new Date(now()).toISOString(); if (j.reports) { delete j.reports.sent; delete j.reports.stuck; } paint(); address(); tick(); }, function (e) { if (ST !== me) return; me.busy = ''; if (!gate(e)) me.msg = t('hoFail'); paint(true); }); }
  /* the server counted more than this page knew (another video was approved meanwhile): the card shows the new numbers, nothing was started */
  function over(e) { return String(e && e.message) === 'over'; }
  /* over the week: only with a second tap */
  function sure(k) {
    var me = ST; clearTimeout(sure2T); if (me.sure2 === k) return yes(k === 'sureall' ? 'all' : 'yes', true);
    me.sure2 = k; paint(true); sure2T = setTimeout(function () { if (ST === me && me.sure2) { me.sure2 = ''; paint(true); } }, 6000);
  }
  /* a shorter preview, or one with something changed: free, and made by itself like the first one */
  function again(b, went) {
    var me = ST, j = job(); return CN.call(Object.assign({action: 'job_again', id: j.id}, b)).then(function (r) {
      if (ST !== me) return; var reps = {}, q; for (q in j.reports || {}) if (q !== 'preview' && q !== 'stuck') reps[q] = j.reports[q]; reps.change = Object.assign({n: r.n || 1, at: new Date(now()).toISOString()}, b.short ? {short: C.PLAN.sec} : {why: b.why || [], note: b.note || ''}); me.watching = r.watching === true;
      if (b.rolls != null) { j.payload = Object.assign({}, j.payload, {broll_n: b.rolls}); j.files = (j.files || []).filter(function (f) { var m = /^still-(\d{1,2})\./.exec((f && f.name) || ''); return !m || +m[1] <= b.rolls + 1; }); }
      j.state = r.state || 'queued'; j.reports = reps; j.progress = null; j.started_at = null; j.preview_at = null;
      try { var o = JSON.parse(localStorage.getItem('lowi.studio.ai.told.v1') || '{}') || {}; delete o[j.id + ':preview']; localStorage.setItem('lowi.studio.ai.told.v1', JSON.stringify(o)); } catch (e) { } if (W.StudioShelf && W.StudioShelf.again) W.StudioShelf.again(j.id);
      me.busy = ''; me.copied = false; me.went = !!went; me.auto = false; me.msg = ''; me.since = Date.now(); me.ask = null; if (went) toldIt(true); [BIG, VID, VO, RO, WID].forEach(function (x) { if (P.get(x)) P.close(x); }); paint(); address(); tick(); var top = P.get(PID); if (top) top.scrollTop = 0;
    });
  }
  function shorter() { var me = ST; if (!me || me.busy || !job()) return; me.busy = 'yes'; me.msg = ''; paint(true); again({short: true}).catch(function (e) { if (ST !== me) return; me.busy = ''; if (!gate(e)) me.msg = t(String(e && e.message) === 'limit' ? 'chMax' : 'hoFail'); paint(true); }); }
  /* ---------- "Something is wrong": the finished video goes back once more (30 Dec 2026) ----------
     A page of its own: what is wrong (one tap or two), a line of words if it is something else, one button. The server keeps it with the
     job, and the address the assistant has already says what to change. An older server does not know it (can.redo): then no button. */
  function canRedo(j) { return !!(ST && ST.can.redo && j && j.state === 'official_ready' && film(j, 'official')); }
  function wbody() { var el = P.get(WID); return el ? el.querySelector('.st-pg-b') : null; }
  /* what sending it back uses of the week (the server says it with the job: secOf) */
  function needOf(j, w) { var x = j.sec; return !x ? 0 : w.why.length === 1 && w.why[0] === 'sound' ? x.sound : w.why.length === 1 && w.why[0] === 'phone' ? x.phone : x.need; }
  function costHTML(j, w) {
    if (w.prev) return '<p class="ho-fine ho-near">' + esc(t('chFree')) + '</p>'; if (!PL() || !ST.can.plan || !j.sec || !w.why.length) return ''; var p = PL().get(), x = needOf(j, w), f = C.fitOf(p, x);
    return '<p class="ho-fine ho-near' + (f.over ? ' wk-line is-over' : '') + '">' + esc(!x ? t('lmAgain0') : p.more ? t('lmUse', {x: x}) + ' ' + t('lmUsed', {u: p.used}) : t(f.over ? 'lmOver' : 'lmAgain', {x: x, l: p.left})) + '</p>';
  }
  function wrongHTML(j) {
    var w = ST.wrong, other = w.why.indexOf('other') >= 0, l = C.REDO.why.filter(function (k) { return k === 'lips' ? !w.prev && !!j.parts : k !== 'phone' || (j.payload && j.payload.app); }), ok = w.why.length && !(other && w.why.length === 1 && !w.note.trim()), x = needOf(j, w), out = !w.prev && PL() && ST.can.plan && j.sec && C.fitOf(PL().get(), x).over > 0;
    var doors = !w.prev || w.mid ? [] : (canLook(j) ? [['review', 'chPics']] : []).concat(canRoll(j) ? [['rolls', 'chRoll']] : [], canVoice(j) ? [['voice', 'chVoice']] : [], canWords(j) ? [['text2', 'chWords']] : []); if (doors.length) l = l.filter(function (k) { return !(k === 'look' && canLook(j)) && !(k === 'sound' && canWords(j)); });
    if (w.prev && !w.mid && !canChange(j)) l = [];
    return '<div class="cx ho ho--wrong">' + lead(w.prev ? 'chQ' : 'rdQ') + doors.map(function (d) { return '<button type="button" class="ld-row ho-pick ho-door" data-ho="' + d[0] + '"><span>' + esc(t(d[1])) + '</span><b aria-hidden="true">›</b></button>'; }).join('') + '<div class="ho-picks" role="group" aria-label="' + esc(t(w.prev ? 'chQ' : 'rdQ')) + '">' + l.map(function (k) {
      var on = w.why.indexOf(k) >= 0; return '<button type="button" class="ld-row ho-pick' + (on ? ' is-on' : '') + '" data-ho="why" data-v="' + k + '" aria-pressed="' + on + '"><i aria-hidden="true">' + (on ? TICK : '') + '</i><span>' + esc(why(k, w.prev)) + '</span></button>'; }).join('') + '</div>' +
      (other ? '<textarea class="cx-in ho-note" rows="3" maxlength="' + C.REDO.note + '" aria-label="' + esc(t('rdNote')) + '" placeholder="' + esc(t('rdNote')) + '">' + esc(w.note) + '</textarea>' : '') +
      (w.prev && !w.why.length ? '' : btn('redo', w.prev ? t('chAgain') : ok && out ? (w.sure ? t('lmSure2') : t('lmSure', {x: x})) : t('rdAgain'), 'ld-btn--primary', '', {off: !ok || w.busy})) + costHTML(j, w) + '<p class="cx-msg' + (w.msg ? ' is-on' : '') + '" role="status">' + esc(w.msg) + '</p>' + (w.prev ? '' : '<p class="ho-fine ho-near">' + esc(t(j.parts ? 'rdParts' : 'rdKeep')) + '</p>') + '</div>';
  }
  function wpaint() { var b = wbody(), j = job(), f; if (!b || !ST || !ST.wrong || !j) return; var a = b.contains(D.activeElement) && D.activeElement.getAttribute('data-v'); b.innerHTML = wrongHTML(j); if (a && (f = b.querySelector('[data-v="' + a + '"]'))) try { f.focus({preventScroll: true}); } catch (e) { } }
  function wrong() {
    var j = job(), me = ST, mid = !!j && ST.can.fresh === true && (j.state === 'queued' || j.state === 'working'), prev = mid || !!j && j.state === 'preview_ready'; if (!prev && !canRedo(j)) return; if (((j.reports || {})[prev ? 'change' : 'redo'] || {}).n >= (prev ? C.REDO.again : C.REDO.max)) return say(t(prev ? 'chMax' : 'rdMax'));
    var v = body() && body().querySelector('video'); if (v) try { v.pause(); } catch (e) { }
    me.wrong = {why: [], note: '', busy: false, msg: '', prev: prev, mid: mid, sure: false};
    P.push(WID, {title: t(prev ? 'chGo' : 'rdGo'), html: '', cls: 'cx-page ho-page', onClose: function () { if (ST === me) me.wrong = null; }, render: function (b) {
      b.addEventListener('click', wtap); b.addEventListener('input', function (e) { if (!me.wrong || !e.target.classList.contains('ho-note')) return; me.wrong.note = e.target.value; var g = b.querySelector('[data-ho="redo"]'); if (g) g.disabled = me.wrong.busy || (me.wrong.why.length === 1 && !me.wrong.note.trim()); }); }}); wpaint();
  }
  function wtap(e) {
    var b = e.target.closest ? e.target.closest('[data-ho]') : null, w = ST && ST.wrong; if (!b || !w || w.busy) return; var k = b.getAttribute('data-ho'), v = b.getAttribute('data-v'), i;
    if (k === 'why') { i = w.why.indexOf(v); if (i >= 0) w.why.splice(i, 1); else w.why.push(v); w.msg = ''; w.sure = false; wpaint(); if (v === 'other' && i < 0) { var x = wbody().querySelector('.ho-note'); if (x) try { x.focus(); } catch (e2) { } } return; }
    if (k === 'review') return review(); if (k === 'rolls') return askOpen(RO, 'chRoll'); if (k === 'voice') return voice(); if (k === 'text2') return openText();
    if (k !== 'redo') return; var me = ST, j = job(), note = w.why.indexOf('other') >= 0 ? w.note : '', rb; if (!j) return;
    /* 30 Dec 2026 (night): "Text or voice is wrong" on a preview no longer goes straight to a new preview: it opens the
       text picker, where the person sees the text, changes it, and confirms it. Only a confirmed text is made again. */
    if (w.prev && !w.mid && w.why.indexOf('sound') >= 0 && XC && ST.can.pick) { me.wrong = null; P.close(WID); return openText(); }
    if (w.prev) { w.busy = true; w.msg = ''; wpaint(); return again({why: w.why, note: note}).catch(function (er) { if (ST !== me || !me.wrong) return; w.busy = false; if (!gate(er)) w.msg = t(String(er && er.message) === 'limit' ? 'chMax' : 'hoFail'); wpaint(); }); }
    rb = {action: 'job_redo', id: j.id, why: w.why, note: note};
    if (PL() && me.can.plan && j.sec) { if (C.fitOf(PL().get(), needOf(j, w)).over > 0 && !w.sure) { w.sure = true; return wpaint(); } rb.sure = w.sure === true; }
    w.busy = true; w.msg = ''; wpaint();
    CN.call(rb).then(function (r) {
      if (ST !== me) return; var reps = {}, q; for (q in j.reports || {}) if (q !== 'official') reps[q] = j.reports[q]; reps.redo = {n: r.n || 1, at: new Date(now()).toISOString(), why: w.why, note: w.why.indexOf('other') >= 0 ? w.note.trim() : ''};
      j.state = r.state || 'approved'; if (j.parts) j.parts = {of: j.parts.of, told: j.parts.told, secs: j.parts.secs, ok: 0, bad: [], passed: []}; j.reports = reps; j.progress = null; j.official_started_at = null; j.official_at = null; j.approved_at = new Date(now()).toISOString(); j.approved_by = 'person';
      /* the note "your video is ready" may come once more, and the tile says New again */
      try { var o = JSON.parse(localStorage.getItem('lowi.studio.ai.told.v1') || '{}') || {}; delete o[j.id + ':official']; localStorage.setItem('lowi.studio.ai.told.v1', JSON.stringify(o)); } catch (e3) { } if (W.StudioShelf && W.StudioShelf.again) W.StudioShelf.again(j.id);
      me.copied = false; me.msg = ''; me.since = Date.now(); me.blob = null; me.blobOf = ''; P.close(WID); paint(); address(); tick(); var top = P.get(PID); if (top) top.scrollTop = 0;
    }, function (er) { if (ST !== me || !me.wrong) return; w.busy = false; if (er && er.body && er.body.plan && PL()) PL().took(er.body.plan, er.body.now); if (!over(er) && !gate(er)) w.msg = t(String(er && er.message) === 'limit' ? 'rdMax' : 'hoFail'); wpaint(); });
  }
  /* ---------- the pictures (31 Dec 2026, midday, Emmanuel: "it's actually tedious having to do it manually. So let's remove that manual check,
     and let's just have a let [the assistant] check if the images are all correct and logical") ----------
     The assistant looks at all of them before a preview may come at all (connect-core.js ROW). This page shows them, a tap makes one large, and
     one button has them checked once more: the message is copied and the assistant opens in the same tap. Nobody marks anything.
     ---------- the voice (same message: "they don't like how it sounds ... add like a little prompt") ----------
     The sound of the preview to listen to, a few words to tap, a line of one's own. Only the voice is made again; the pictures stay. */
  function pbody(id) { var el = P.get(id); return el ? el.querySelector('.st-pg-b') : null; }
  function sendBtn(label, off, busy) {
    return ST.url && H.open && !busy && !off ? '<a class="ld-btn ld-btn--block ld-btn--primary" data-rv="go" href="' + esc(H.open) + '" target="_blank" rel="noopener"><span>' + esc(label) + '</span></a>'
      : '<button type="button" class="ld-btn ld-btn--block ld-btn--primary" data-rv="go"' + (busy || off ? ' disabled' : '') + '><span>' + esc(busy ? t('txBusy') : label) + '</span></button>';
  }
  function noteBox(k, v) { return '<textarea class="cx-in ho-note" rows="2" maxlength="' + C.REDO.note + '" aria-label="' + esc(t(k)) + '" placeholder="' + esc(t(k)) + '">' + esc(v) + '</textarea>'; }
  function askMsg(r) { return '<p class="cx-msg' + (r.msg ? ' is-on' : '') + '" role="status">' + esc(r.msg) + '</p>'; }
  function reviewHTML(r) {
    var l = shots(job());
    return '<div class="cx ho ho--review">' + lead('rvSub') + '<div class="ho-rv-grid">' + l.map(function (f, i) { return '<div class="ho-rv-p"><button type="button" class="ho-rv-t" data-rv="big" data-v="' + i + '" aria-label="' + esc(t('rvBig', {a: i + 1})) + '"><img alt="" src="' + esc(f.url) + '"><b aria-hidden="true">' + (i + 1) + '</b></button></div>'; }).join('') + '</div>' +
      noteBox('rvNote', r.note) + askMsg(r) + '<div class="ho-rv-foot">' + sendBtn(t('rvGo'), false, r.busy) + '</div><p class="ho-fine ho-near">' + esc(t('rvRetryS')) + '</p></div>';
  }
  function voiceHTML(r) {
    var j = job(), v = film(j, 'preview') || film(j), l = C.AGAIN.tune.filter(function (k) { return k !== 'me' || W.StudioTalk && W.StudioTalk.has(); });
    return '<div class="cx ho ho--voice"><h2 class="ho-tx-h">' + esc(t('voHear')) + '</h2>' + (v ? '<audio class="ho-voice" controls preload="metadata" src="' + esc(v.url) + '" aria-label="' + esc(t('chVoice')) + '"></audio>' : '') +
      '<h2 class="ho-tx-h">' + esc(t('voQ')) + '</h2><div class="ho-vo" role="group" aria-label="' + esc(t('voQ')) + '">' + l.map(function (k) { var on = r.why.indexOf(k) >= 0; return '<button type="button" class="ho-voc" data-rv="tune" data-v="' + k + '" aria-pressed="' + on + '">' + esc(t('vo_' + k)) + '</button>'; }).join('') + '</div>' +
      noteBox('voNote', r.note) + askMsg(r) + sendBtn(t('voGo'), !r.why.length && !r.note.trim(), r.busy) + '<p class="ho-fine ho-near">' + esc(t('voKeep')) + '</p>' +
      (canWords(j) ? '<button type="button" class="ld-row ho-pick ho-door" data-rv="words"><span>' + esc(t('voText')) + '</span><b aria-hidden="true">›</b></button>' : '') + '</div>';
  }
  /* ---------- the B-rolls (31 Dec 2026, 13:30) ---------- another number of them: the assistant places them anew, the rest stays */
  function rollsOff(r) { return r.n === rollsOf(job()) && !r.note.trim(); }
  function rollsHTML(r) {
    var j = job(), sec = rollSec(j), l = '', i; for (i = 0; i <= Math.max(C.rollMax(sec), 1); i++) l += '<button type="button" class="ho-voc" role="radio" data-rv="rolls" data-v="' + i + '" aria-checked="' + (i === r.n) + '">' + (i || esc(t('roNone'))) + '</button>';
    return '<div class="cx ho ho--voice">' + rollHTML(j) + '<h2 class="ho-tx-h" id="hoRolls">' + esc(t('roQ')) + '</h2><div class="ho-vo" role="radiogroup" aria-labelledby="hoRolls">' + l + '</div><p class="ho-fine ho-near">' + esc(t('roNow', {a: rollsOf(j) || t('roNone')}) + (sec ? ' ' + t('roTip', {s: sec, a: C.rollTip(sec)}) : '')) + '</p>' +
      noteBox('roNote', r.note) + askMsg(r) + sendBtn(t('chAgain'), rollsOff(r), r.busy) + '<p class="ho-fine ho-near">' + esc(t('roKeep')) + '</p></div>';
  }
  /* the sound goes on playing while words are tapped: only the parts that change are painted */
  function askPaint(only) {
    var r = ST && ST.ask, b = r && pbody(r.id); if (!b) return;
    if (!only) { b.innerHTML = r.id === VO ? voiceHTML(r) : r.id === RO ? rollsHTML(r) : reviewHTML(r); return; }
    r.why.concat(C.AGAIN.tune).forEach(function (k) { var c = b.querySelector('[data-rv="tune"][data-v="' + k + '"]'); if (c) c.setAttribute('aria-pressed', String(r.why.indexOf(k) >= 0)); });
    var g = b.querySelector('[data-rv="go"]'), m = b.querySelector('.cx-msg'); if (g) g.outerHTML = r.id === VO ? sendBtn(t('voGo'), !r.why.length && !r.note.trim(), r.busy) : r.id === RO ? sendBtn(t('chAgain'), rollsOff(r), r.busy) : sendBtn(t('rvGo'), false, r.busy); if (m) m.outerHTML = askMsg(r);
  }
  function askOpen(id, title) {
    var j = job(), me = ST, v = body() && body().querySelector('video'); if (!j) return; if (v) try { v.pause(); } catch (e) { }
    if (((j.reports || {}).change || {}).n >= C.REDO.again) return say(t('chMax'));
    me.ask = {id: id, n: id === RO ? C.rollTip(rollSec(j)) : 0, why: [], note: '', msg: '', busy: false};
    P.push(id, {title: t(title), html: '', cls: 'cx-page ho-page', onClose: function () { if (ST === me && me.ask && me.ask.id === id) { me.ask = null; paint(true); } }, render: function (b) {
      b.addEventListener('click', askTap); b.addEventListener('input', function (e) { var r = ST && ST.ask; if (!r || !e.target.classList.contains('ho-note')) return; var had = !!r.note.trim(); r.note = e.target.value; if (had !== !!r.note.trim()) askPaint(true); });
    }}); askPaint(); address();
  }
  function review() { if (RV && canLook(job())) askOpen(VID, 'chPics'); }
  function voice() { askOpen(VO, 'chVoice'); }
  /* one picture as large as the screen lets it be; Back goes to all of them */
  function rbig(i) {
    var l = shots(job()), f = l[i]; if (!f) return;
    P.push(BIG, {title: t('rvPos', {a: i + 1, b: l.length}), html: '<div class="cx ho"><img class="ho-rv-one" alt="" src="' + esc(f.url) + '"></div>', cls: 'cx-page ho-page'});
  }
  function askSend(went) {
    var me = ST, r = me && me.ask; if (!r || r.busy) return; r.busy = true; r.msg = ''; askPaint(true);
    again(r.id === RO ? {why: ['broll'], rolls: r.n, note: r.note} : {why: r.id === VO ? ['voice'].concat(r.why) : ['pics'], note: r.note}, went).catch(function (e) { if (ST !== me || me.ask !== r) return; r.busy = false; if (!gate(e)) r.msg = t(String(e && e.message) === 'limit' ? 'chMax' : 'hoFail'); askPaint(true); });
  }
  function askTap(e) {
    var b = e.target.closest ? e.target.closest('[data-rv]') : null, r = ST && ST.ask; if (!b || !r || r.busy) return; var k = b.getAttribute('data-rv'), v = b.getAttribute('data-v'), i;
    if (k === 'big') return rbig(+v || 0);
    if (k === 'words') return openText();
    /* slower and faster, livelier and calmer: the last one tapped counts */
    if (k === 'tune') { i = r.why.indexOf(v); if (i >= 0) r.why.splice(i, 1); else { [['slow', 'fast'], ['lively', 'calm'], ['me', 'new']].forEach(function (p) { var x = p[0] === v ? p[1] : p[1] === v ? p[0] : ''; if (x && r.why.indexOf(x) >= 0) r.why.splice(r.why.indexOf(x), 1); }); r.why.push(v); } r.msg = ''; return askPaint(true); }
    if (k === 'rolls') { r.n = +v; r.msg = ''; i = pbody(RO); if (i) i.querySelectorAll('[data-rv="rolls"]').forEach(function (x) { x.setAttribute('aria-checked', String(+x.getAttribute('data-v') === r.n)); }); return askPaint(true); }
    if (k !== 'go') return; if (b.tagName !== 'A') return askSend(false);
    /* the message is on the clipboard before the assistant opens; the job itself is changed while the person is on the way there */
    give(e, C.passSay(L, ST.url, true), {onOpen: function () { if (!ST) return; ST.went = true; askSend(true); }});
  }
  /* ---------- the saved style: what it holds, and forgetting it ---------- */
  function gbody() { var el = P.get(GID); return el ? el.querySelector('.st-pg-b') : null; }
  function styleHTML() {
    var sig = RV.sigLoad(), k = RV.sigCount(sig, 'kept'), w = RV.sigCount(sig, 'wrong');
    return '<div class="cx ho ho--style">' + lead('rvSigT') + '<p class="ho-then">' + esc(sig.jobs ? t('rvSigBody', {k: k, w: w}) : t('rvSigNone')) + '</p>' +
      (RV.sigText(sig) ? '<p class="ho-text">' + esc(RV.sigText(sig)) + '</p>' : '') +
      (sig.jobs ? btn('sigreset', t(ST.sigSure ? 'rvSigSure' : 'rvSigReset'), 'ld-btn--glass') : '') + '</div>';
  }
  function style() {
    var me = ST; if (!RV) return; me.sigSure = false;
    P.push(GID, {title: t('rvSigSee'), html: '', cls: 'cx-page ho-page', onClose: function () { if (ST === me) { me.sigSure = false; paint(true); } }, render: function (b) {
      b.addEventListener('click', function (e) {
        var x = e.target.closest ? e.target.closest('[data-ho="sigreset"]') : null; if (!x || !ST) return;
        if (!me.sigSure) { me.sigSure = true; var g = gbody(); if (g) g.innerHTML = styleHTML(); return; }
        RV.sigSave(RV.sigNew()); me.sigSure = false; P.close(GID);
      });
    }});
    var g = gbody(); if (g) g.innerHTML = styleHTML();
  }
  function del() {
    var me = ST; clearTimeout(sureT);
    if (!me.sure) { me.sure = true; paint(true); sureT = setTimeout(function () { if (ST === me && me.sure) { me.sure = false; paint(true); } }, 4000); return; }
    var id = me.job; P.close(PID); if (id) CN.jobDelete(id).then(function () { if (me.onGone) me.onGone(id); }, function () { });
  }
  function tap(e) {
    var a = e.target.closest ? e.target.closest('[data-al]') : null; if (a && ST) return CN.alTap(a.getAttribute('data-al'), function () { paint(true); }, function () { P.close(PID); open({}); });
    var b = e.target.closest ? e.target.closest('[data-ho]') : null; if (!b || !ST) return; var k = b.getAttribute('data-ho');
    if (k === 'yes' || k === 'loop' || k === 'six' || k === 'all') return yes(k);
    if (k === 'sure' || k === 'sureall') return sure(k);
    if (k === 'short') return shorter(); if (k === 'simple') return simple();
    if (k === 'copy') return copy();
    if (k === 'share') return share();
    /* 29 Dec 2026: the invite code goes to the clipboard with the tap that opens the sign-up page, and with its own button */
    if (k === 'get' || k === 'code') { if (H.code) copyCode(); return; }
    if (k === 'open') { var mg = ST; give(e, textOf(job()), {onOpen: function () { if (ST !== mg) return; ST.went = true; toldIt(true); paint(true); }}); return; }
    if (k === 'again') { if (ST.had0) { var id = ST.job, gone = ST.onGone, close = ST.onClose0; P.close(PID); return open({job: id, onGone: gone, onClose: close}); } return start(); }
    if (k === 'edit') return edit(e); if (k === 'noedit') { ST.editAsk = true; ST.msg = ''; editSet(false); return paint(true); } if (k === 'cut' || k === 'orig') { ST.orig = k === 'orig'; paint(true); return keepFile(); }
    if (k === 'retry') return retry(e); if (k === 'keepit') { ST.lookAsk = true; ST.msg = ''; lookSet(false); return paint(true); }
    if (k === 'wrong') return wrong();
    if (k === 'review') return review();
    if (k === 'text2') return openText();
    if (k === 'style') return style();
    if (k === 'text') return text(job());
    if (k === 'save') return save();
    if (k === 'pics') return savePics();
    if (k === 'post') return post();
    if (k === 'del') return del(); if (k === 'fresh') return fresh();
  }

  /* o: {make: function -> Promise<job id>} for a new job, {job: id} for one that waits or is ready, or nothing: connect only.
     onClose() runs when the page closes; onGone(id) after its job was deleted here. */
  function open(o) {
    o = o || {};
    ST = {step: 'busy', make: typeof o.make === 'function' ? o.make : null, job: typeof o.job === 'string' ? o.job : '', join: !o.make && !o.job, jobs: null, can: {}, wrong: null, url: '', copied: false, sure: false, sure2: '', msg: '', err: '', busy: '', had: null, joined: false, since: 0, expect: null, skew: 0, watching: false, onGone: o.onGone || null, onJoin: o.onJoin || null, why: o.why === true, onClose0: o.onClose || null, ready: o.ready === true, poster: typeof o.poster === 'string' ? o.poster : '', blob: null, blobOf: '', getting: false, had0: typeof o.job === 'string' && !!o.job};
    P.push(PID, {title: t(ST.job ? 'hoDoneT' : ST.join ? 'hoAdd' : 'hoT'), html: '', cls: 'cx-page ho-page', onClose: function () { clearTimeout(pollT); clearTimeout(copyT); clearTimeout(sureT); clearTimeout(sure2T); clearInterval(tockT); var v = body() && body().querySelector('video'); if (v) try { v.pause(); } catch (e) { } ST = null; if (o.onClose) try { o.onClose(); } catch (e) { } },
      render: function (b) { b.addEventListener('click', tap); }});
    /* opened straight from the app (the note, a phone notification) the Studio is still starting: signed in or not, member or not, is only
       known a moment later. So it asks again after 0.7, 1.5 and 3 s before it says that it did not work. */
    if (ST.job) { var me = ST, tries = 0, ask = function () { CN.jobList().then(function (r) { if (ST !== me) return; if (!r.ok && tries < 3 && navigator.onLine !== false) { pollT = setTimeout(ask, [700, 1500, 3000][tries++]); return; } if (!r.ok) { me.ready = false; me.step = 'fail'; me.err = t('hoFail'); return paint(); } took(r); var j = job(); me.ready = false; if (!j) { me.step = 'fail'; me.gone = true; me.err = t('hoGone'); return paint(); } if (view(j) === 'send') return start(); me.step = 'ready'; me.since = Date.now(); paint(); if (view(j) === 'done' || view(j) === 'prev') { keepFile(); seen(j); play(); } address(); if (view(j) !== 'done' || C.reviewOf(j, now()) || C.editOf(j, now())) pollT = setTimeout(tick, EVERY); }); }; ask(); paint(); }
    else start();
  }
  /* one short line for a list in another room: what this job is at. '' = nothing special (it waits) */
  function line(j) {
    if (!j) return ''; if (j.state === 'preview_ready') return t('pvLine'); if (j.state === 'official_ready') return C.reviewOf(j) ? t('nx_retry') : C.editOf(j) ? C.editNews(C.editOf(j), L).head : t(C.editedOf(j) ? 'edReady' : 'ofLead');
    var b = C.barOf(j, Date.now()), x = b && b.on ? C.newsOf(b, L) : null; return x ? x.head + (x.sub ? ' · ' + x.sub : '') : j.state === 'approved' ? t('nx_tell') : j.state === 'queued' || j.state === 'working' && b && b.opened ? t('nx_give') : '';
  }
  var api = W.StudioHandoff = {_go: go, app: openApp, line: line, open: open, give: give, clean: clean, text: text, shows: function (id) { return !!ST && ST.job === id && !!P.get(PID); }, name: function () { return H.name; }, word: t,
    /* the saved content signature, for whoever sends a job (connect.js reads the same store through review-core) */
    sig: function () { return RV ? RV.sigTextStored() : ''; }};
})();
