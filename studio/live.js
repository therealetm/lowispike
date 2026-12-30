/* studio/live.js (10 Dec 2026, owner message 13: "a visible live window of what it's doing, like Claude Code's activity view"). The one
   run of the Studio's text engine and the Live window that shows it. studio/live-core.js holds the pure parts (stream parser, reducer,
   words); this file talks to the server and draws.
   - Write: POST studio-ai {action:"write", v:1, stream:true, run:<uuid>} (DATA_CONTRACTS.md "studio-ai write"). The answer is an SSE
     stream (start, step, example, plan, thought, draft, verdict, repair, text, done, error). Each `text` lands on its part at once,
     only while the B-roll is still cut the same way (cut signature); `done.texts` is authoritative.
   - No getReader (old phones): stream:false, the events come back in one JSON answer and are replayed 50 ms apart.
   - The stream breaks after `start`: "Connection lost. Getting your texts…", then {action:"run", id} every 3 s for up to 90 s. The run
     id, account, B-roll and cut signature are kept in localStorage 'lowi.studio.run.v1' (the last run only, at most 300 events), so a
     phone that locked mid-run recovers once when the Studio opens again.
   - Old server (400 bad_action): today's captions / spoken call, three steps the phone can tell itself, and the note "Live details
     need the newest server".
   - Stop: the stream is aborted and the server is told {action:"stop", id}. Texts already applied stay.
   - Ask (a question in the dock): the existing knowledge {action:"ask"} with a `misty` row, the answer and its numbered sources, and
     "Write texts about this". */
(function (W, D) {
  'use strict';
  var S = W.STUDIO, C = W.StudioLiveCore; if (!S || !C || W.StudioLive) return;
  var KEY = 'lowi.studio.run.v1', MAXEV = 300;
  var VM = null, R = null, HOST = null, OPEN = false, STICK = true, TICK = 0, HOOK = {}, ANS = null, LIS = [], PREV = [];
  var lang = function () { return S.L; };
  var esc = S.esc;
  var RM = W.matchMedia && W.matchMedia('(prefers-reduced-motion: reduce)');
  function reduced() { return !!(RM && RM.matches); }

  /* ---------- the last run, on this phone only ---------- */
  function store() {
    if (!R || R.ask) return;
    var ev = R.events.filter(function (e) { return e.type !== 'thought'; }).concat(R.events.filter(function (e) { return e.type === 'thought'; }).slice(-30));
    ev.sort(function (p, q) { return ((p.data && p.data.seq) || 0) - ((q.data && q.data.seq) || 0); });
    try { localStorage.setItem(KEY, JSON.stringify({id: R.id, account: R.account, rollId: R.rollId, cutSig: R.sig, kind: R.kind, done: !!R.ended, t0: R.t0, runOf: R.runOf || null, note: VM && VM.note || '', events: ev.slice(-MAXEV)})); } catch (e) { }
  }
  function load() { try { var o = JSON.parse(localStorage.getItem(KEY) || 'null'); return o && o.id ? o : null; } catch (e) { return null; } }

  /* ---------- the server ---------- */
  function canStream() { try { return !!(W.ReadableStream && W.Response && 'body' in W.Response.prototype && W.ReadableStream.prototype.getReader && W.TextDecoder); } catch (e) { return false; } }
  function post(body, o) {
    o = o || {};
    return S.tok().then(function (tk) {
      var h = {'Content-Type': 'application/json', apikey: S.PUBKEY, Authorization: 'Bearer ' + tk}; if (o.stream) h.Accept = 'text/event-stream';
      return fetch(S.SBURL + '/functions/v1/' + (o.fn || 'studio-ai'), {method: 'POST', headers: h, body: JSON.stringify(body), signal: o.signal, onShow: o.onShow});   /* onShow: what the server can already show while the assistant works (studio/helper.js) */
    });
  }
  function json(r) { return r.json().catch(function () { return {}; }); }

  /* ---------- events into the model and the window ---------- */
  function emit(k, x) { LIS.forEach(function (f) { try { f(k, x); } catch (e) { } }); }
  function feed(ev) {
    if (!R || !ev || !ev.type) return;
    var d = ev.data || {};
    if (d.seq && R.seen[d.seq]) return;
    if (d.seq) { R.seen[d.seq] = 1; R.lastSeq = Math.max(R.lastSeq, d.seq); }
    R.events.push(ev);
    if (ev.type === 'start') R.started = true;
    VM = C.liveReduce(VM, ev, lang());
    if (ev.type === 'text') land(d);
    if (ev.type === 'done') { (d.texts || []).forEach(function (x) { land(x, true); }); finish(); }
    if (ev.type === 'error' && !(R.events.some(function (e) { return e.type === 'done'; }))) { R.errored = true; }
    store(); paint(); emit('event', ev);
  }
  /* a text lands only on the parts it was written for (§3.8: same B-roll, same seconds, same number of parts) */
  /* done.texts is authoritative: a text that landed earlier gets the alternatives the server added at the pick (a passing spare),
     without touching its words (review, 10 Dec 2026: they were dropped, so the Part page's New text ran out and paid for a run) */
  function land(d, fromDone) {
    if (!d || !R) return;
    var lk = d.slot + ':' + d.target;
    if (R.landed[lk]) { if (fromDone && HOOK.alts && (d.alts || []).length > (R.landed[lk].alts || 0)) HOOK.alts(d, {id: R.id, kind: R.kind, rollId: R.rollId, account: R.account}); return; }
    var now = HOOK.sig ? HOOK.sig(R.rollId, R.kind) : R.sig;
    if (R.kind === 'broll' && now !== R.sig) {
      if (!R.cutWarn) { R.cutWarn = true; VM = C.liveReduce(VM, {type: 'step', data: {id: 'cut', state: 'warn', p: {}, say: C.w('cutChanged', lang())}}, lang()); }
      return;
    }
    R.landed[lk] = {alts: (d.alts || []).length};
    if (HOOK.text) HOOK.text(d, {id: R.id, kind: R.kind, rollId: R.rollId, account: R.account});
  }
  function finish() {
    if (!R || R.ended) return;
    R.ended = true; clearInterval(TICK); TICK = 0; OPEN = false;
    if (VM && VM.state === 'run') VM.state = R.errored ? 'fail' : 'ok';
    if (VM && R.oldSrv) VM.note = C.w('oldSrv', lang());
    store(); paint();
    var fin = VM && VM.final, run = {id: R.id, kind: R.kind, rollId: R.rollId, account: R.account, state: VM ? VM.state : 'fail', runOf: R.runOf, why: R.why || ''};
    if (HOOK.done) HOOK.done(fin, run);
    emit('done', run);
  }
  function fail(code) {
    if (!R) return; R.why = code || 'ai_failed';
    feed({type: 'error', data: {error: code || 'ai_failed'}});
    R.errored = true; finish();
  }

  /* ---------- one run ---------- */
  /* o = {kind, targets, n, ask, paste, account, pool, avoid, rollId, sig, runOf:{i,k}} */
  function run(o) {
    if (R && !R.ended) return false;
    var stream = canStream(), id = C.uuid(), R0 = R;
    var body = C.payloadOf({kind: o.kind, targets: o.targets, n: o.n, ask: o.ask, paste: o.paste, account: o.account, pool: o.pool, avoid: o.avoid, lang: o.lang || S.L, ui: S.L, run: id, stream: stream});
    R = {id: id, kind: body.kind, body: body, o: o, account: (o.account || {}).id || '', rollId: o.rollId || '', sig: o.sig || '', runOf: o.runOf || null, t0: Date.now(),
      events: [], seen: {}, lastSeq: 0, landed: {}, started: false, ended: false, ac: W.AbortController ? new W.AbortController() : null};
    /* a Write of more than 12 parts is several runs: the earlier runs' rows stay in the window above this one (integration, 10 Dec
       2026: unfolding a 13-part Write showed only the last run's one text) */
    if (o.runOf && o.runOf.i > 1 && VM && VM.steps.length && R0 && R0.ended && R0.runOf) PREV.push({title: C.w('runOf', lang(), {i: R0.runOf.i, k: R0.runOf.k}) + ' · ' + C.doneRow(VM, lang()).replace(/^[✓!✕] /, ''), html: VM.steps.map(rowHTML).join('')});
    else PREV = [];
    VM = C.blank(); VM.state = 'run'; VM.t0 = R.t0; VM.kind = body.kind; VM.n = body.kind === 'broll' ? (body.targets || []).length : body.n; ANS = null; OPEN = false; STICK = true;
    /* the first row says what was sent */
    if (o.ask) VM = C.liveReduce(VM, {type: 'step', data: {id: 'wish', state: 'ok', p: {wish: String(o.ask).slice(0, 120)}}}, lang());
    if (o.paste) VM = C.liveReduce(VM, {type: 'step', data: {id: 'wish', state: 'ok', p: {wish: '“' + String(o.paste).replace(/\s+/g, ' ').slice(0, 90) + '…”'}}}, lang());
    clearInterval(TICK); TICK = setInterval(tick, 1000);
    store(); paint(); emit('start', {id: id, kind: R.kind});
    if (OLDSRV) legacy(); else send(0);   /* an old server said bad_action once: the next runs of this visit skip the write call */
    return true;
  }
  var OLDSRV = false;
  /* the plan and what is under way, before the texts are there; each event counts once (its seq) */
  function shown(l) { (Array.isArray(l) ? l : []).map(C.evOf).filter(Boolean).forEach(function (e) { if (e.type !== 'done') feed(e); }); }
  function send(tries) {
    var my = R;
    post(my.body, {stream: my.body.stream, signal: my.ac && my.ac.signal, onShow: function (l) { if (my === R && !my.ended) shown(l); }}).then(function (r) {
      if (my !== R || my.ended) return;
      var ct = String(r.headers.get('content-type') || '');
      if (!r.ok) return json(r).then(function (j) { pre(r.status, j); });
      if (/event-stream/.test(ct) && r.body && r.body.getReader) return read(r, my);
      return json(r).then(function (j) { replay(j, my); });
    }).catch(function (e) {
      if (my !== R || my.ended) return;
      if (e && e.name === 'AbortError') return;
      if (!my.started && tries < 1) return setTimeout(function () { if (my === R && !my.ended) send(tries + 1); }, 1200);   /* before start: once more, same run id */
      if (my.started) return recover();
      if (W.navigator && W.navigator.onLine === false) return fail('offline');
      fail('ai_failed');
    });
  }
  /* answers before the stream (§3.3) */
  function pre(status, j) {
    var e = (j && j.error) || '';
    if (status === 400 && e === 'bad_action') return legacy();
    /* 30 Dec 2026: the person's own assistant: stopped by them, nobody connected, or it could not do it */
    if (e === 'stopped') { feed({type: 'error', data: {error: 'stopped'}}); R.errored = true; return finish(); }
    if (e === 'connect_first' || e === 'helper_failed' || e === 'helper_full' || e === 'helper_day' || e === 'app_old' || e === 'share_used') return fail(e);
    if (status === 409 || e === 'running') return recover(true);
    /* a refused gate ends the run the normal way too: home.js clears the shimmering parts, the queue and the camera's ↻ (review, 10 Dec 2026) */
    if (status === 401 || status === 403) { if (e !== 'origin' && HOOK.gate) HOOK.gate(); var my = R; my.ended = true; clearInterval(TICK); TICK = 0; VM = null; paint();
      var gr = {id: my.id, kind: my.kind, rollId: my.rollId, account: my.account, state: 'gate', runOf: my.runOf}; if (HOOK.done) HOOK.done(null, gr); emit('done', gr); return; }
    /* the server's worker had too little time left for a whole run: nothing was charged, the same run id goes again (a fresh worker) */
    if (status === 503 && e === 'worker' && (R.retries || 0) < 2) { var mine = R; mine.retries = (mine.retries || 0) + 1; return setTimeout(function () { if (mine === R && !mine.ended) send(0); }, 700 * mine.retries * mine.retries); }
    if (status === 429 && e === 'limit') { feed({type: 'error', data: {error: 'limit'}}); R.errored = true; finish(); emit('limit'); return; }
    /* JSON mode with nothing made (429 busy, 502 ai_failed, 504 timeout) still carries the run's events, ending in error and done */
    if (j && Array.isArray(j.events) && j.events.length && (e === 'busy' || e === 'ai_failed' || e === 'timeout')) return replay(j, R);
    fail(e === 'not_configured' ? 'not_configured' : e === 'bad_request' ? 'bad_request' : e === 'busy' ? 'busy' : e === 'timeout' ? 'timeout' : 'ai_failed');
  }
  function read(r, my) {
    var rd = r.body.getReader(), dec = new TextDecoder(), fs = {};
    var take = function (list) { list.forEach(function (ev) { if (my === R) feed(ev); }); };
    var pump = function () {
      return rd.read().then(function (x) {
        if (my !== R) { try { rd.cancel(); } catch (e) { } return; }
        if (x.done) { take(C.sseFeed(fs, dec.decode() + '\n\n')); return ended(my); }
        take(C.sseFeed(fs, dec.decode(x.value, {stream: true})));
        if (my.ended) { try { rd.cancel(); } catch (e) { } return; }
        return pump();
      });
    };
    return pump().catch(function (e) { if (my !== R || my.ended || (e && e.name === 'AbortError')) return; if (my.started) recover(); else fail('ai_failed'); });
  }
  function ended(my) { if (my !== R || my.ended) return; if (my.started) recover(); else fail('ai_failed'); }
  /* JSON mode or a finished run with the same id: the same events, 50 ms apart */
  function replay(j, my) {
    var ev = ((j && (j.events || (j.run && j.run.events))) || []).map(C.evOf).filter(Boolean);   /* the server's events are flat: {type, seq, t, ...} */
    if (!ev.some(function (e) { return e.type === 'done'; }) && j && j.done) ev.push({type: 'done', data: j.done});
    if (!ev.length) { if (j && Array.isArray(j.texts)) return legacyAnswer(j); return fail('ai_failed'); }
    var i = 0;
    (function next() {
      if (my !== R || my.ended) return;
      if (i >= ev.length) { if (!my.ended) finish(); return; }
      feed(ev[i++]);
      setTimeout(next, 50);
    })();
  }
  /* the stream broke after start (or the run is still going on the server): ask for it every 3 s, at most 160 s (an instant run is over by then) */
  function recover(running) {
    var my = R; if (!my || my.ended || my.polling) return;
    my.polling = true;
    if (!running) VM = C.liveReduce(VM, {type: 'step', data: {id: 'lost', state: 'warn', p: {}, say: C.w('lost', lang())}}, lang());
    paint();
    var until = Date.now() + 160000, HP = W.StudioHelper;
    (function poll() {
      if (my !== R || my.ended) return;
      post({action: 'run', id: my.id}).then(function (r) { return json(r).then(function (j) { return {ok: r.ok, status: r.status, j: j}; }); }).then(function (x) {
        if (my !== R || my.ended) return;
        /* the server does not know this run (404), is an old one (400) or the session is gone (401/403): asking again does not help */
        if (!x.ok && [400, 401, 403, 404].indexOf(x.status) >= 0) return fail('timeout');
        var rn = x.j && x.j.run;
        if (rn && rn.status && rn.status !== 'run') {
          (rn.events || []).map(C.evOf).filter(Boolean).forEach(function (e) { if (!e.data.seq || e.data.seq > my.lastSeq) feed(e); });
          if (!my.ended && rn.done) feed({type: 'done', data: rn.done});
          if (!my.ended) finish();
          return;
        }
        /* 30 Dec 2026: the assistant has it. What can be shown is shown, the line at the bottom says how it stands, and the run is
           asked for again when it moved on, however long that takes */
        if (rn && rn.status === 'run' && HP && HP.follow) { shown(rn.events); return HP.follow(my.id, function (st) { if (my !== R || my.ended) return; if (st === 'stopped') { feed({type: 'error', data: {error: 'stopped'}}); R.errored = true; return finish(); }
          /* none: nobody was asked, the app's own AI is writing right now: look again in a moment, never in circles (30 Dec 2026, evening) */
          if (st === 'none') { if (Date.now() > until) return fail('timeout'); return setTimeout(poll, 3000); }
          poll(); }); }
        if (Date.now() > until) return fail('timeout');
        setTimeout(poll, 3000);
      }).catch(function () { if (my !== R || my.ended) return; if (Date.now() > until) return fail('timeout'); setTimeout(poll, 3000); });
    })();
  }
  /* ---------- the old server (400 bad_action): today's captions / spoken, kept only for this ---------- */
  function legacyBody(o) {
    var a = o.account || {}, pool = o.pool || [];
    var liked = (a.liked || []).map(function (x) { return typeof x === 'string' ? x : x && x.t; }).filter(Boolean).slice(0, 12).map(function (s) { return String(s).slice(0, 300); });
    var ex = pool.slice(0, 20).map(function (e) { return {screen: String(e.screen || '').slice(0, 500), hook: e.hook || '', text: String(e.transcript || (e.strategy || []).join(' ') || '').slice(0, 260), views: e.views || 0}; });
    var bio = [a.bio, a.about].filter(Boolean).join('\n\n').slice(0, 3000), avoid = (o.avoid || []).slice(0, 40).map(function (s) { return String(s).slice(0, 200); });
    var base = {brief: String(a.about || '').slice(0, 6000), pocket: '', onePov: false, taste: liked, avoid: avoid, say: o.ask || '', paste: o.paste ? String(o.paste).slice(0, 1200) : '', bio: bio, examples: ex, lang: o.lang || S.L};
    if (o.kind === 'spoken') return Object.assign({action: 'spoken', n: Math.max(1, Math.min(12, +o.n || 6))}, base);
    return Object.assign({action: 'captions', mode: 'write', clips: (o.targets || []).map(function (t) { return {sec: t.sec > 21 ? 13 : t.sec, style: 'same as every other text'}; })}, base);
  }
  function legacy() {
    var my = R; my.oldSrv = true; OLDSRV = true;
    C.synthetic({run: my.id, kind: my.kind, n: VM.n, pool: (my.o.pool || []).length}, lang()).forEach(function (e) { feed(e); });
    VM.note = C.w('oldSrv', lang()); paint();
    post(legacyBody(my.o)).then(function (r) { return json(r).then(function (j) { return {r: r, j: j}; }); }).then(function (x) {
      if (my !== R || my.ended) return;
      if (!x.r.ok) { var e = x.j && x.j.error; if (x.r.status === 401 || x.r.status === 403) { if (HOOK.gate) HOOK.gate(); } return fail(x.r.status === 429 ? 'limit' : e === 'timeout' ? 'timeout' : 'ai_failed'); }
      legacyAnswer(x.j);
    }).catch(function (e) { if (my === R && !my.ended && !(e && e.name === 'AbortError')) fail('ai_failed'); });
  }
  function legacyAnswer(j) {
    var my = R, tx = ((j && j.texts) || []).map(function (s) { return String(s || '').trim(); }), texts = [], kept = [];
    if (my.kind === 'broll') (my.o.targets || []).forEach(function (t, i) { if (tx[i]) texts.push({slot: i + 1, target: t.id, text: tx[i], checked: false, alts: []}); else kept.push(t.id); });
    else tx.filter(Boolean).forEach(function (s, i) { texts.push({slot: i + 1, target: null, text: s, checked: false, alts: []}); });
    var seq = 100;
    feed({type: 'step', data: {seq: seq++, id: 'write', state: 'ok', p: {n: texts.length}, say: ''}});
    texts.forEach(function (x) { feed({type: 'text', data: Object.assign({seq: seq++}, x)}); });
    feed({type: 'done', data: {seq: seq++, run: my.id, texts: texts, kept: kept, ms: Date.now() - my.t0, rewritten: 0, dropped: 0}});
    if (!my.ended) finish();
    if (VM) { VM.note = C.w('oldSrv', lang()); if (VM.state === 'warn' && !kept.length) VM.state = 'ok'; }
    store(); paint();
  }
  function stop() {
    var my = R; if (!my || my.ended) return;
    try { if (my.ac) my.ac.abort(); } catch (e) { }
    if (W.StudioHelper && W.StudioHelper.drop) W.StudioHelper.drop(my.id);
    if (!my.oldSrv && !my.ask) post({action: 'stop', id: my.id}).catch(function () { });
    feed({type: 'error', data: {error: 'stopped'}});
    finish();
  }

  /* ---------- Ask: a question goes to your Knowledge (knowledge {action:"ask"}, unchanged on the server) ---------- */
  function ask(q) {
    if (R && !R.ended) return false;
    var my = R = {id: 'ask' + Date.now(), ask: true, kind: 'ask', events: [], seen: {}, lastSeq: 0, landed: {}, started: true, ended: false, t0: Date.now(), o: {}};
    VM = C.blank(); VM.state = 'run'; VM.t0 = my.t0; VM.kind = 'ask'; ANS = {q: q, text: '', cites: []}; OPEN = false; STICK = true; PREV = [];
    VM = C.liveReduce(VM, {type: 'step', data: {id: 'misty', state: 'run', p: {}}}, lang());
    clearInterval(TICK); TICK = setInterval(tick, 1000); paint(); emit('start', {id: my.id, kind: 'ask'});
    post({action: 'ask', q: String(q).slice(0, 500), lang: S.L}, {fn: 'knowledge'}).then(function (r) { return json(r).then(function (j) { return {r: r, j: j}; }); }).then(function (x) {
      if (my !== R) return;
      if (x.r.status === 401 || x.r.status === 403) { my.ended = true; clearInterval(TICK); VM = null; ANS = null; paint(); if (HOOK.gate) HOOK.gate(); emit('done', {id: my.id, state: 'gate'}); return; }
      var j = x.j || {};
      /* 30 Dec 2026: the person's own assistant answers; what stopped it is said as it is (before: only "today's questions are used up"
         and "the AI is full", the app's own limits, which are gone) */
      var why = {connect_first: 'askOff', helper_failed: 'askFail', stopped: 'askStop', helper_full: 'helper_full', helper_day: 'helper_day', app_old: 'app_old', share_used: 'share_used'}[j.error] || (x.r.status === 429 ? 'busy' : 'ai_failed');
      if (!x.r.ok || !j.ok) { VM = C.liveReduce(VM, {type: 'step', data: {id: 'misty', state: 'fail', p: {}}}, lang()); VM = C.liveReduce(VM, {type: 'error', data: {error: why}}, lang()); ANS = null; }
      else {
        VM = C.liveReduce(VM, {type: 'step', data: {id: 'misty', state: 'ok', p: {}}}, lang()); VM.state = 'ok';
        ANS.text = String(j.answer || ''); ANS.cites = (j.cites || j.sources || []).slice(0, 8); ANS.empty = !!j.empty;
      }
      my.ended = true; clearInterval(TICK); TICK = 0; OPEN = true; paint(); emit('done', {id: my.id, kind: 'ask', state: VM.state});
    }).catch(function () { if (my !== R) return; VM = C.liveReduce(VM, {type: 'error', data: {error: 'ai_failed'}}, lang()); ANS = null; my.ended = true; clearInterval(TICK); paint(); emit('done', {id: my.id, kind: 'ask', state: 'fail'}); });
    return true;
  }

  /* ---------- the window ---------- */
  function tick() { if (!R || R.ended) { clearInterval(TICK); TICK = 0; return; } var h = HOST && HOST.querySelector('.st-lv-n'); if (h) h.textContent = clock(); emit('tick'); }
  function secs() { if (!VM) return 0; if (VM.final && VM.final.ms) return Math.round(VM.final.ms / 1000); return Math.max(0, Math.round((Date.now() - (VM.t0 || Date.now())) / 1000)); }
  function clock() { var s = R && !R.ended ? Math.round((Date.now() - R.t0) / 1000) : secs(); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); }
  function ico(state) {
    if (state === 'run') return reduced() ? '<i class="st-lv-i is-run" aria-hidden="true">…</i>' : '<i class="st-lv-i is-run" aria-hidden="true"><span class="st-spin"></span></i>';
    return '<i class="st-lv-i is-' + (state || 'ok') + '" aria-hidden="true">' + (state === 'fail' ? '✕' : state === 'warn' ? '!' : '✓') + '</i>';
  }
  function current() { if (!VM || !VM.steps.length) return ''; var r = VM.steps.filter(function (s) { return s.state === 'run'; }); var s = r.length ? r[r.length - 1] : VM.steps[VM.steps.length - 1]; return s.title || ''; }
  function kidHTML(k) {
    var L = lang();
    if (k.role === 'writer') return '<p class="st-k st-k-w' + (k.ok === false ? ' is-bad' : '') + '"><em class="st-tag st-tag-w">' + esc(C.w('writer', L)) + '</em><span>' + esc(k.text) + '</span></p>';
    if (k.role === 'editor' || k.role === 'check') return '<p class="st-k st-k-e' + (k.ok ? '' : ' is-bad') + '"><em class="st-tag st-tag-' + (k.role === 'check' ? 'c' : 'e') + '">' + esc(C.w(k.role === 'check' ? 'check' : 'editor', L)) + '</em><span>' + esc(k.text) + '</span></p>';
    return '<p class="st-k st-k-x"><span>' + esc(k.text) + '</span></p>';
  }
  function rowHTML(s) {
    var th = s.thoughts || [], all = HOST && HOST.__th && HOST.__th[s.id];
    var t3 = all ? th : th.slice(-3);
    return '<div class="st-lv-r is-' + esc(s.state) + '" data-id="' + esc(s.id) + '">' + ico(s.state) +
      '<div class="st-lv-rt"><b>' + esc(s.title || s.id) + '</b>' + (s.detail ? '<small class="st-lv-d" aria-hidden="true">' + esc(s.detail).replace(/\n/g, '<br>') + '</small>' : '') + '</div></div>' +
      (s.kids.length || th.length ? '<div class="st-lv-k" aria-live="off">' + s.kids.map(kidHTML).join('') +
        (t3.length ? '<div class="st-ths' + (!all && th.length > 3 ? ' is-cut' : '') + '" data-th="' + esc(s.id) + '">' + t3.map(function (x) { return '<p class="st-th">' + esc(C.w('thinking', lang())) + ' · ' + esc(x) + '</p>'; }).join('') + '</div>' : '') + '</div>' : '');
  }
  function ansHTML() {
    if (!ANS || !ANS.text) return '';
    return '<div class="st-ans ld-in"><p class="st-ans-t">' + C.answerHTML(ANS.text, ANS.cites) + '</p>' +
      (ANS.cites.length ? '<p class="ld-label">' + esc(C.w('sources', lang())) + '</p><div class="ld-chips st-ans-c">' + ANS.cites.map(function (c, i) {
        var lbl = '[' + (c.n || i + 1) + '] ' + String(c.title || c.sub || '').slice(0, 40), u = c.url && /^https:\/\//.test(c.url) ? c.url : '';
        return u ? '<a class="ld-chip" href="' + esc(u) + '" target="_blank" rel="noopener noreferrer">' + esc(lbl) + '</a>' : '<span class="ld-chip">' + esc(lbl) + '</span>'; }).join('') + '</div>' : '') +
      '<button type="button" class="ld-btn ld-btn--glass ld-btn--block st-ans-w" data-live="askw">' + esc(C.w('askAbout', lang())) + '</button></div>';
  }
  function paint() {
    if (!HOST) return;
    if (!VM || (!VM.steps.length && !ANS)) { HOST.hidden = true; HOST.innerHTML = ''; HOST.__k = ''; return; }
    HOST.hidden = false;
    var running = R && !R.ended, L = lang(), pre0 = R && R.runOf && R.runOf.k > 1 ? C.w('runOf', L, {i: R.runOf.i, k: R.runOf.k}) + ' · ' : '';
    var folded = !running && !OPEN && R && !R.ask, ro = R && R.runOf, last = !running && ro && ro.k > 1 && ro.i === ro.k && VM.state !== 'fail';
    var sum = C.doneRow(VM, L, last ? ro : null).replace(/^[✓!✕] /, ''), pre1 = last ? '' : pre0, st1 = last && ro.w && VM.state === 'ok' ? 'warn' : VM.state;
    var body = (PREV.length ? PREV.map(function (x) { return '<p class="ld-label st-lv-run">' + esc(x.title) + '</p>' + x.html; }).join('') + (R && R.runOf ? '<p class="ld-label st-lv-run">' + esc(C.w('runOf', L, {i: R.runOf.i, k: R.runOf.k})) + '</p>' : '') : '') +
      VM.steps.map(rowHTML).join('') + (VM.note ? '<p class="ld-fine st-lv-note">' + esc(VM.note) + '</p>' : '') + (VM.unchecked ? '<p class="ld-fine st-lv-note">' + esc(C.w('notChecked', L)) + '</p>' : '');
    /* a question's header is the question, its row says what it does (it said "Reading your Knowledge" twice) */
    var htxt = R && R.ask && ANS ? '“' + String(ANS.q || '').replace(/\s+/g, ' ').slice(0, 90) + '”' : pre0 + (running ? current() : current() || C.w('live', L));
    var head = '<div class="st-lv-h">' + ico(running ? 'run' : VM.state) + '<b class="st-lv-t" aria-hidden="' + (running ? 'false' : 'true') + '">' + esc(htxt) + '</b><span class="st-lv-n" aria-hidden="true">' + clock() + '</span></div>';
    var h;
    if (folded) h = '<button type="button" class="ld-row st-lv-fold" data-live="fold" aria-expanded="false">' + ico(st1) + '<span class="ld-row-tx"><b>' + esc(pre1 + sum) + '</b></span>' + (W.LowiDesign ? W.LowiDesign.icon('chev', 'ld-chev') : '›') + '</button>';
    else if (!running && R && !R.ask) h = '<button type="button" class="ld-row st-lv-fold" data-live="fold" aria-expanded="true">' + ico(st1) + '<span class="ld-row-tx"><b>' + esc(pre1 + sum) + '</b></span>' + (W.LowiDesign ? W.LowiDesign.icon('chev', 'ld-chev st-chev-up') : '›') + '</button><div class="st-lv-b">' + body + '</div>';
    else h = head + (R && R.ask && ANS && ANS.text && !running ? '' : '<div class="st-lv-b">' + body + '</div>') + ansHTML();
    if (HOST.__k === h) return;
    var b0 = HOST.querySelector('.st-lv-b'), top0 = b0 ? b0.scrollTop : 0;
    HOST.__k = h; HOST.innerHTML = h;
    HOST.className = 'ld-card ld-card--flat st-live' + (running ? ' is-run' : '') + (folded ? ' is-fold' : '');
    var b = HOST.querySelector('.st-lv-b');
    if (b) { if (running && STICK) b.scrollTop = b.scrollHeight; else b.scrollTop = top0; b.onscroll = function () { if (!R || R.ended) return; STICK = b.scrollTop + b.clientHeight >= b.scrollHeight - 24; }; }
  }
  function mount(host) {
    HOST = host; HOST.__k = ''; HOST.__th = HOST.__th || {};
    host.setAttribute('role', 'log'); host.setAttribute('aria-live', 'polite'); host.setAttribute('aria-label', C.w('live', lang()));
    if (!host.__live) { host.__live = 1; host.addEventListener('click', function (e) {
      var b = e.target.closest('[data-live]'), th = e.target.closest('[data-th]'), d = e.target.closest('.st-lv-d');
      if (b && b.dataset.live === 'fold') { OPEN = !OPEN; HOST.__k = ''; paint(); return; }
      if (b && b.dataset.live === 'askw') { var q = ANS && ANS.q; if (q && HOOK.askWrite) HOOK.askWrite(q); return; }
      if (th) { var id = th.getAttribute('data-th'); HOST.__th[id] = !HOST.__th[id]; HOST.__k = ''; paint(); return; }
      if (d) d.classList.toggle('is-open');
    }); }
    paint();
  }
  /* reopening the Studio: the last run's log, folded; a run that never finished is asked for once */
  function init() {
    var o = load(); if (!o || VM) return;
    R = {id: o.id, kind: o.kind, account: o.account, rollId: o.rollId, sig: o.cutSig, runOf: o.runOf, t0: o.t0 || Date.now(), events: [], seen: {}, lastSeq: 0, landed: {}, started: true, ended: false, o: {}, restored: true};
    VM = C.blank(); VM.t0 = R.t0;
    var done = o.done;
    (o.events || []).forEach(function (ev) { var d = ev.data || {}; if (d.seq) { R.seen[d.seq] = 1; R.lastSeq = Math.max(R.lastSeq, d.seq); } R.events.push(ev); VM = C.liveReduce(VM, ev, lang()); });
    if (o.note) VM.note = o.note;
    /* texts of a finished run were applied when they came; only an unfinished one is fetched again */
    if (done) { R.ended = true; if (VM.state === 'run') VM.state = VM.final ? 'ok' : 'warn'; paint(); return; }
    Object.keys(VM.tiles).forEach(function (k) { R.landed[VM.tiles[k].slot + ':' + k] = 1; });
    recover(true);   /* 30 Dec 2026: nothing broke: it went on while the app was closed */
  }

  W.StudioLive = {
    run: run, ask: ask, stop: stop, mount: mount, init: init,
    hook: function (h) { for (var k in h) HOOK[k] = h[k]; },
    on: function (f) { if (typeof f === 'function') LIS.push(f); },
    running: function () { return !!(R && !R.ended); },
    state: function () { return {vm: VM, running: !!(R && !R.ended), kind: R ? R.kind : '', ready: VM ? VM.ready : 0, n: VM ? VM.n : 0, secs: R && !R.ended ? Math.round((Date.now() - R.t0) / 1000) : secs(), runOf: R && R.runOf, answer: ANS}; },
    open: function (on) { OPEN = on !== false; if (HOST) { HOST.__k = ''; paint(); } },
    clear: function () { if (R && !R.ended) return; VM = null; R = null; ANS = null; PREV = []; paint(); },
    _legacyBody: legacyBody, _canStream: canStream, KEY: KEY
  };
})(window, document);
