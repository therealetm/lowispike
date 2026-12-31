/* studio/remix.js (27 Dec 2026): "Make a video (AI)", one screen, a generator.
   Emmanuel, 27 Dec 2026, about the row of question pages this file drew until that evening: "Dude, I'm so confused. What did you
   even do? I wanted our own image AI video generator. That's all I wanted, to be honest. I wanted to be able to take a selfie of
   mine, prompt it, and then a video is generated ... and not just that, I want to be able to take a selfie of mine, then click one of
   the videos in my swipe files, and then it will ... remix it. So it will put me in a similar situation ... the way he talks, the way
   his gestures, everything. But it's just my face and my text."
   So the door (Studio > You > AI > "Make a video (AI)") opens ONE page, rx:
     at the bottom, on the keyboard when it is up: the composer. Two square slots (You: a selfie; Like this: a video from the Swipe
       file, optional), one text box, and one row: Video | Photo, the length, what the tap costs, send.
     above it: what was made. While something is being made, one card with one plain line that changes and the first picture as soon
       as it exists; when it is there, the video (or the photo) with Save and Share and a row of small actions; under it the earlier
       ones as a strip; with nothing made yet, one sentence that says what it needs.
   ONE tap on send runs everything in order (go): watch the "Like this" video and read it -> write the words (or take the typed ones
   exactly) -> the first picture of each clip -> each clip -> join, cut the pauses, captions. Every step is written into the entry
   before the next one starts, so leaving, coming back and a reload go on from that step; a step that failed says so in one line with
   "Try again". The tap spends what the number beside the send button says and never more.
   Pages behind it, each one step on the Studio's stack (studio/pages.js) and each back to the one screen:
     rx-you     You: the person's own photos (the store "AI photo of me" uses, studio/ai-media.js): take a selfie, choose a photo
     rx-like    Like this: the saved Swipe file videos as a picture grid, strongest first; one tap picks
     rx-script  Change the words: the scenes' words, the look, another hook; nothing of the video changes until its button
     rx-film    Film it myself: the Studio's own camera with the words as its shot list
     rx-model   Which model makes it (27 Dec 2026, night): one row per video model that is on for this person; one tap picks.
                Its chip stands in the composer's row only when more than one model is on. From it, and from the price when it
                runs on the person's own key, one more step leads to "Your own key" (studio/own-key.js).
   What stays where:
   - localStorage lowi.studio.remix.v1        what was made (the text, what was learned, the words, where each one stands; no pictures)
   - localStorage lowi.studio.remix.comp.v1   what is in the composer and not sent yet, and the video model the person chose
   - IndexedDB lowi-remix / files             the first pictures, the clips, the joined video and its cut versions
   - localStorage lowi.ai.faces               the person's own photos (studio/ai-media.js)
   None of it is uploaded or backed up. A photo leaves the phone only inside the one request that makes a picture from it.
   Every rule (lists, limits, checks, the instructions for the AI, all words in EN / DE / ES) is studio/remix-core.js. */
(function (W, D) {
  'use strict';
  var S = W.STUDIO, C = W.StudioRemixCore, P = W.StudioPages; if (!S || !C || !P || W.StudioRemix) return;
  var L = C.langOf(S.L), esc = S.esc, LIM = C.LIMITS, CKEY = 'lowi.studio.remix.comp.v1', OLD = 'lowi.studio.remix.things.v1';
  function t(k, o) { return C.t(k, L, o); }
  function AM() { return W.StudioAiMedia || {}; }
  function call(body) { var a = AM(); return a.call ? a.call(body) : Promise.reject(new Error('ai')); }
  function acc() { return (W.StudioAcc && W.StudioAcc.cur && W.StudioAcc.cur()) || {}; }
  function LG() { return W.StudioLangs || null; }
  function outLang() { return C.langOf(acc().lang || L); }
  function sw() { try { return (S.sw && S.sw()) || []; } catch (e) { return []; } }
  var SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">';
  var IC = {
    play: SVG + '<rect x="5" y="3" width="14" height="18" rx="3"/><path d="M10.5 9.2v5.6l4.4-2.8z" fill="currentColor"/></svg>',
    cam: SVG + '<path d="M4 8.5A2.5 2.5 0 0 1 6.5 6h1.2l1.2-1.8h6.2L16.3 6h1.2A2.5 2.5 0 0 1 20 8.5v8A2.5 2.5 0 0 1 17.5 19h-11A2.5 2.5 0 0 1 4 16.5z"/><circle cx="12" cy="12.5" r="3.2"/></svg>',
    pic: SVG + '<rect x="3.5" y="4.5" width="17" height="15" rx="3"/><path d="M4 16l4.6-4.4 3.6 3.2 2.6-2.2L20 16.6"/><path d="M15.5 9h.01"/></svg>',
    mic: SVG + '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg>',
    ok: SVG.replace('1.8', '2.4') + '<path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
    plus: SVG.replace('1.8', '2.2') + '<path d="M12 5.5v13M5.5 12h13"/></svg>',
    x: SVG.replace('1.8', '2.2') + '<path d="M7 7l10 10M17 7L7 17"/></svg>',
    send: SVG.replace('1.8', '2.4') + '<path d="M12 19V6M6.5 11.2L12 5.5l5.5 5.7"/></svg>',
    key: SVG + '<circle cx="8" cy="15" r="3.6"/><path d="M10.7 12.3L18.5 4.5M15 8l2.6 2.6M17.6 5.4l2 2"/></svg>',
    pin: SVG + '<path d="M12 21s6.500-5.600 6.500-10.800a6.500 6.500 0 0 0-13 0C5.500 15.400 12 21 12 21z"/><circle cx="12" cy="10" r="2.300"/></svg>',
    talk: SVG + '<circle cx="9" cy="8" r="4"/><path d="M2.500 20c.6-3.800 3.200-5.800 6.500-5.800s5.900 2 6.500 5.800M17 6.500a4 4 0 0 1 0 4M19.600 4.500a7 7 0 0 1 0 8"/></svg>',
    aa: SVG + '<path d="M4 8V5.500h10V8M9 5.500V18M7 18h4M14.500 12.500V11h6v1.500M17.500 11v7M16.200 18h2.600"/></svg>',
    shirt: SVG + '<path d="M8.5 4l3.5 1.8L15.5 4l5 3.6-2.6 3.4-1.9-1.2V20h-9V9.8L5.1 11 2.5 7.6z"/></svg>',
    coin: SVG + '<ellipse cx="12" cy="12" rx="8" ry="8"/><path d="M12 8.2v7.6M9.6 10.2h3.3a1.4 1.4 0 0 1 0 2.8h-1.8a1.4 1.4 0 0 0 0 2.8h3.3" stroke-width="1.5"/></svg>'
  };
  var SPIN = '<span class="st-spin rx-spin" aria-hidden="true"></span>';

  /* ---------------- files on this phone (IndexedDB; in memory where the phone has none) ---------------- */
  var DBP = null, MEM = {}, URLS = {}, noStore = false;
  function db() {
    if (!DBP) DBP = new Promise(function (ok) {
      try { var r = W.indexedDB.open('lowi-remix', 1); r.onupgradeneeded = function () { r.result.createObjectStore('files'); }; r.onsuccess = function () { ok(r.result); }; r.onerror = r.onblocked = function () { noStore = true; ok(null); }; }
      catch (e) { noStore = true; ok(null); }
    });
    return DBP;
  }
  function put(k, v) {
    if (URLS[k]) { try { URL.revokeObjectURL(URLS[k]); } catch (e) { } delete URLS[k]; }
    return db().then(function (d) { if (!d) { MEM[k] = v; return; }
      return new Promise(function (ok) { try { var x = d.transaction('files', 'readwrite'); x.objectStore('files').put(v, k); x.oncomplete = function () { ok(); }; x.onerror = x.onabort = function () { MEM[k] = v; ok(); }; } catch (e) { MEM[k] = v; ok(); } }); });
  }
  function get(k) {
    return db().then(function (d) { if (!d || MEM[k] != null) return MEM[k];
      return new Promise(function (ok) { try { var q = d.transaction('files').objectStore('files').get(k); q.onsuccess = function () { ok(q.result); }; q.onerror = function () { ok(undefined); }; } catch (e) { ok(undefined); } }); });
  }
  /* everything whose name starts with `pre` */
  function del(pre) {
    Object.keys(MEM).forEach(function (k) { if (k.indexOf(pre) === 0) delete MEM[k]; });
    Object.keys(URLS).forEach(function (k) { if (k.indexOf(pre) === 0) { try { URL.revokeObjectURL(URLS[k]); } catch (e) { } delete URLS[k]; } });
    return db().then(function (d) { if (!d) return;
      return new Promise(function (ok) { try { var x = d.transaction('files', 'readwrite'); x.objectStore('files').delete(W.IDBKeyRange.bound(pre, pre + '\uffff')); x.oncomplete = x.onerror = x.onabort = function () { ok(); }; } catch (e) { ok(); } }); });
  }
  function keys() {
    return db().then(function (d) { if (!d) return Object.keys(MEM);
      return new Promise(function (ok) { try { var q = d.transaction('files').objectStore('files').getAllKeys(); q.onsuccess = function () { ok(q.result || []); }; q.onerror = function () { ok([]); }; } catch (e) { ok([]); } }); });
  }
  /* an address a picture or video element can show; '' when the file is not on this phone */
  function url(k) {
    if (URLS[k]) return Promise.resolve(URLS[k]);
    return get(k).then(function (v) { if (v == null) return ''; if (typeof v === 'string') return 'data:image/jpeg;base64,' + v; if (!URLS[k]) URLS[k] = URL.createObjectURL(v); return URLS[k]; });
  }
  function toBlob(b64, mime) { var bin = W.atob(b64), n = bin.length, u = new Uint8Array(n), i; for (i = 0; i < n; i++) u[i] = bin.charCodeAt(i); return new Blob([u], {type: mime}); }
  function copy(from, to) { return get(from).then(function (v) { if (v != null) return put(to, v); }); }
  function wipe(id) { del('pic:' + id + ':'); del('clip:' + id + ':'); del('final:' + id); del('cut:' + id + ':'); del('wear:' + id); }

  /* ---------------- what was made (one entry per video or photo) ---------------- */
  var DR = null;
  function drafts() { if (!DR) { var raw = '[]'; try { raw = localStorage.getItem(C.KEY) || '[]'; } catch (e) { } DR = C.draftsLoad(raw); } return DR; }
  function save(d) {
    if (d) d.up = Date.now();
    DR = drafts().sort(function (a, b) { return b.up - a.up; });
    DR.splice(LIM.drafts).forEach(function (x) { wipe(x.id); });
    try { localStorage.setItem(C.KEY, JSON.stringify(DR)); } catch (e) { }
  }
  function byId(id) { return drafts().filter(function (d) { return d.id === id; })[0] || null; }
  function dropDraft(d) {
    DR = drafts().filter(function (x) { return x !== d; }); save(); wipe(d.id);
    if (d.queue) { var c = comp(); if (c.gone.indexOf(d.id) < 0) c.gone = c.gone.concat(d.id).slice(-40); saveComp(); took(d); }
  }
  /* Connect your AI: the person acted on a script their assistant queued (made it, changed its words, filmed it, deleted it). The
     queue on the server is told; telling it twice does no harm, and pullQueue tells it again should this not have arrived. */
  function took(d) {
    if (!d || !d.queue) return;
    if (!d.queue.took) { d.queue.took = true; if (byId(d.id)) save(); }
    var SC = W.StudioConnect; if (SC && SC.done) SC.done(d);
  }
  /* a script from the assistant that nothing has been made of yet: it waits, it is not a stopped run */
  function waits(d) { return !!d.queue && !d.run && !d.fail && d.stage !== 'done' && !made(d); }
  /* scripts the assistant queued wait on this screen as entries with nothing made; only a tap makes one. They take free places only
     (a finished video is never pushed out for one; the rest keep waiting on the server). One the assistant took back before the
     person acted on it leaves again. When the queue could not be asked, nothing changes. */
  function pullQueue() {
    var SC = W.StudioConnect; if (!SC || !SC.queue) return;
    SC.queue().then(function (r) {
      if (!r || !r.ok) return;
      var here = {}, c = comp(), ch = false, t0 = Date.now(), fresh = '';
      r.list.forEach(function (x) { here[x.id] = 1; });
      drafts().slice().forEach(function (d) {
        if (!d.queue || d.queue.took || here[d.id] || !waits(d)) return;
        DR = drafts().filter(function (x) { return x !== d; }); wipe(d.id); if (CUR === d.id) CUR = ''; ch = true;
      });
      r.list.slice().sort(function (a, b) { return a.ts - b.ts; }).forEach(function (x, i) {       /* oldest first, so the newest one ends up in front */
        var d = byId(x.id);
        if (c.gone.indexOf(x.id) >= 0 || (d && d.queue && d.queue.took)) { SC.done(x); return; }
        if (d || drafts().length >= LIM.drafts) return;
        x.up = t0 + i; drafts().unshift(x); ch = true; fresh = x.id;
      });
      /* a script that just arrived is what the screen shows (unless something is being made): it is why the person's assistant sent them here */
      if (fresh && !running()) { CUR = fresh; SURE = ''; }
      if (ch) { save(); paint(); if (fresh && !running()) toTop(); }
    });
  }
  function faces() { var a = AM(); return a.faces ? a.faces() : []; }
  /* what the video is about: only a topic. Nothing is sold on this screen and no product photo is asked for. */
  function subj(d) { return {name: d.topic || C.t('gTopic', outLang()), gives: '', none: true}; }
  function liked(d) { return !!(d.read && !d.read.free); }
  /* files nobody points to any more: an entry that fell off the list, and what the question pages kept that this screen replaced on
     27 Dec 2026 (the photos of "My things" and their list: nothing can show or remove them any more, so they do not stay) */
  function sweep() {
    try { localStorage.removeItem(OLD); } catch (e) { }
    keys().then(function (ks) { var ok = {}; drafts().forEach(function (d) { ok[d.id] = 1; });
      ks.forEach(function (k) { var id = String(k).split(':')[1]; if (!ok[id]) del(String(k)); }); });
  }
  /* is every picture and video the entry counts on still on this phone? What is gone is made again. */
  function verify(d) {
    return Promise.all(d.scenes.map(function (x, i) { return Promise.all([x.pic === 'ok' ? get('pic:' + d.id + ':' + i) : 1, x.vid === 'ok' ? get('clip:' + d.id + ':' + i) : 1]).then(function (r) {
      var lost = false; if (r[1] == null) { x.vid = 'none'; lost = true; } if (r[0] == null) { x.pic = 'none'; if (x.vid !== 'ok' && x.vid !== 'busy') x.vid = 'none'; lost = true; } return lost; }); })).then(function (l) {
      if (!l.some(Boolean)) return false;
      var n = C.revive(d); if (n) { d.stage = n.stage; d.joined = n.joined; d.edit = n.edit; } save(d);
      return true;
    });
  }

  /* ---------------- credits (the server's numbers; nothing is taken on this side) ---------------- */
  var CR = null, BASE = null;   /* BASE: the server's own answer; CR: that with the chosen model's prices in it (reprice) */
  function loadCR() { var a = AM(); if (!a.credits) return Promise.resolve(null); return a.credits().then(function (j) { if (j) { BASE = j; CR = j; reprice(); paint(); } return j; }); }
  function owner() { return CR ? !!CR.owner : !!(S.owner && S.owner()); }
  /* the phone already knows the credits do not reach: the page where they are bought, without a call and without a message over it */
  function needCredits() { var a = AM(); if (a.buy) a.buy(); }
  function short(n) { return !!(CR && !CR.owner && CR.credits < n); }
  /* the credits do not reach: said in words where the tap was (under the text box, or in `el`), and the page where they are bought opens */
  function lack(n, el) { if (!short(n)) return false; var m = t('gShort', {n: n, c: CR.credits}); if (el === 'box') say(m); else if (el) el.textContent = m; else tell(m); needCredits(); return true; }
  function credLabel(n) { return owner() || !n ? '' : ' · ' + (n === 1 ? t('cred1') : t('credN', {n: n})); }

  /* ---------------- which model makes it (27 Dec 2026, night; DECISIONS.md "which model makes it, and your own key") ----------------
     ML: the video models that are ON for this person, in the list's order (the server's answer to {action: 'models'}, kept as
     C.modelsIn); null while that is not known (not asked yet, not a member, no line). The composer keeps the one the person chose
     (comp().model); with none chosen it is the first one that is on. With fewer than two on, nothing on this screen asks.
     Every number on this screen is what a tap takes with the chosen model: CR carries its prices (nothing at all when it runs on
     the person's own key), so "Again", "Continue +8 s", "Make it move", "Try again" and a script from the assistant say and take
     the same. A tap writes the model and whose key it runs on into the entry (setRoad), so the run takes exactly what the tap said,
     also after a reload: never the app's key in place of the person's, and never theirs in place of the app's. The key itself
     never comes through this file: a request only says `own: true` or `own: false`, and studio/ai-media.js puts it in. */
  var ML = null, MLQ = 0, NOKEY = false, OFFSRV = [];   /* 29 Dec 2026: NOKEY: the server lists no model at all; OFFSRV: what the server last saw refused (ai-media "models": off) */
  function models() { return BASE && ML ? ML : []; }
  function chosen() { var l = models(); return l.length ? C.modelPick(l, comp().model).m : null; }
  function reprice() {
    if (!BASE) return; var p = C.priceOf(chosen(), BASE), k; CR = {}; for (k in BASE) CR[k] = BASE[k];
    CR.picture = p.picture; CR.video = p.video; if (p.own) CR.own = true;
  }
  /* the model that was chosen is not on any more (its key was removed): back to the first one, said once, in one line */
  function settleModel() {
    var c = comp(), r = ML && c.model ? C.modelPick(ML, c.model) : null; if (!r || !r.lost) return;
    var was = C.modelOf(c.model); c.model = ''; saveComp(); MSG = t('mBack', {m: was ? was.name : '', d: r.m.name}); NEED = '';
  }
  function loadML(fresh) {   /* fresh (29 Dec 2026, the owner's "check again"): the server forgets what it saw refused */
    var mine = ++MLQ;
    return call({action: 'models', recheck: fresh === true ? true : undefined}).then(function (j) { if (mine !== MLQ) return; ML = C.modelsIn(j && j.models); NOKEY = !!(j && Array.isArray(j.models) && !j.models.length); OFFSRV = j && Array.isArray(j.off) ? j.off : []; settleModel(); modelsNew(); },
      function (e) { if (mine !== MLQ || noAnswer(e)) return; ML = null; modelsNew(); });   /* a "no" (not a member): the screen is what it always was */
  }
  function modelsNew() { reprice(); paint(); var b = body('model'); if (b) { if (models().length > 1) b.innerHTML = modelHTML(); else P.close('rx-model'); } }
  function setRoad(d) { var m = chosen(); if (m) d.model = m.id; else delete d.model; if (m && m.own) d.own = true; else delete d.own; delete d.prov; }
  /* what a request says about the key: the entry's own road, fixed by the tap that started it */
  function ownOf(d) { return d.own === true; }
  /* one clip, or one photo, with that model: "22 credits", "your key", or "free" for the owner */
  function priceWord(m, n) { return m.own ? t('mOwn') : owner() ? t('mFree') : n === 1 ? t('cred1') : t('credN', {n: n}); }
  function modelHTML() {
    var cur = chosen(), plan = planNow(), photo = plan.mode === 'photo';
    return q(t('mT'), t('mS')) + '<div class="rx-models" role="group" aria-label="' + esc(t('mT')) + '">' + models().map(function (m) {
      /* each row says what the tap would take with that model for what is in the box now: the number beside send after picking it */
      var n = C.genCost(plan, C.priceOf(m, BASE), false).total, row = photo ? t('mRowP', {p: priceWord(m, n)}) : t('mRow', {s: C.secsOf(plan.n, m), p: priceWord(m, n)}), line = C.modelLine(m, L), on = !!cur && cur.id === m.id;
      return '<button type="button" class="rx-mrow' + (on ? ' is-on' : '') + '" data-rx="modelPick" data-id="' + m.id + '" aria-pressed="' + on + '" aria-label="' + esc(t('mRowA', {m: m.name, l: line, r: row})) + '">' +
        '<span class="rx-mtx"><b>' + esc(m.name) + '</b><small>' + esc(line) + '</small></span><span class="rx-mpr">' + esc(row) + '</span><i class="rx-mok" aria-hidden="true">' + (on ? IC.ok : '') + '</i></button>'; }).join('') + '</div>' +
      '<button type="button" class="ld-btn ld-btn--glass ld-btn--block rx-mkey" data-rx="key">' + IC.key + '<span>' + esc(t('mKeyRow')) + '</span></button>';
  }
  function pageModel() { if (models().length > 1) page('model', null, modelHTML()); }
  function pickModel(id) {
    var c = comp(), m = models().filter(function (x) { return x.id === id; })[0]; if (!m) return;
    c.model = m.id; saveComp(); MSG = ''; NEED = ''; reprice(); P.close('rx-model'); paint();
  }
  /* "Your own key", one step further; a key that is saved or removed there changes which models are on, so that is asked again */
  function pageKey() { if (W.StudioOwnKey && W.StudioOwnKey.open) W.StudioOwnKey.open(function () { if (P.get('rx')) loadML(); }); }

  /* ---------------- pages ---------------- */
  function pid(step) { return step === 'gen' ? 'rx' : 'rx-' + step; }
  function page(step, d, html, o) {
    o = o || {};
    return P.push(pid(step), {title: t('title'), html: html, cls: 'rx-page rx-s-' + step, onClose: o.onClose, render: function (body, el) { el.__rx = d ? d.id : ''; body.setAttribute('data-step', step); if (o.after) o.after(body, el); }});
  }
  function body(step, d) { var el = P.get(pid(step)); return el && (!d || el.__rx === d.id) ? el.querySelector('.st-pg-b') : null; }
  function q(h, sub) { return '<h2 class="rx-q">' + esc(h) + '</h2>' + (sub ? '<p class="rx-sub">' + esc(sub) + '</p>' : ''); }
  function foot(html) { return '<div class="rx-foot">' + html + '</div>'; }
  function primary(k, label, o) { o = o || {}; return '<button type="button" class="ld-btn ld-btn--primary ld-btn--block" data-rx="' + k + '"' + (o.off ? ' disabled' : '') + '>' + (o.busy ? SPIN : '') + '<span>' + esc(label) + '</span></button>'; }
  function fill(el, key) { if (!el) return; url(key).then(function (u) { if (!u || !el.isConnected) return; if (KEPT.test(key)) { var im = new Image(); im.onerror = function () { lost(key); }; im.src = u; } if (el.tagName === 'IMG' || el.tagName === 'VIDEO') el.src = u; else el.style.backgroundImage = 'url("' + u + '")'; el.classList.add('has'); }); }
  /* 30 Dec 2026 (Emmanuel's screenshot: the photo of his clothes was an empty square): an iPhone can lose a picture kept as a file. The
     photos of clothes and place are kept as text now, like the ones of the face. One that cannot be shown any more is taken out and said. */
  var KEPT = /^(wear|place):comp$/;
  function lost(key) { var c = comp(), k = key === 'place:comp' ? 'placePic' : 'wearPic'; if (!c[k]) return; c[k] = false; saveComp(); del(key); paintWear(); paintSpot(); say(t('picLost')); }
  function asFile(v) { return typeof v === 'string' ? toBlob(v, 'image/jpeg') : v || null; }
  /* a file that was shown before is there at once; a new one is filled in when it has been read */
  function fileAttr(key) { return URLS[key] ? ' src="' + URLS[key] + '" class="has"' : ' data-file="' + key + '"'; }
  function fillAll(b) { if (b) b.querySelectorAll('[data-file]').forEach(function (el) { fill(el, el.getAttribute('data-file')); }); }

  /* ---------------- the composer: what is chosen and typed, kept until it is sent ---------------- */
  var COMP = null, MSG = '', NEED = '', compT = 0;   /* MSG: why the last tap on send did nothing, said under the text box; NEED: the slot it points at */
  function comp() {
    if (!COMP) { var o = {}; try { o = JSON.parse(localStorage.getItem(CKEY) || '{}') || {}; } catch (e) { o = {}; }
      COMP = {text: C.text(o.text, LIM.prompt), like: String(o.like || '').slice(0, 80), mode: o.mode === 'photo' ? 'photo' : 'video', n: +o.n >= 1 && +o.n <= LIM.scenesMax ? Math.round(+o.n) : 0, cont: /^rx[a-z0-9]+$/.test(String(o.cont)) ? String(o.cont) : '',
        /* scripts of the assistant's queue the person deleted here: should telling the queue have failed, they do not come back */
        gone: (Array.isArray(o.gone) ? o.gone : []).map(String).filter(function (x) { return /^rxq[0-9a-f]{32}$/.test(x); }).slice(-40),
        /* 27 Dec 2026 (night): the video model the person chose ('' = none chosen: the first one that is on) */
        model: typeof o.model === 'string' && o.model && C.modelOf(o.model) ? o.model : '',
        /* 29 Dec 2026: which words a "Like this" video gets ('own' | 'same'), and the look the person asked for (a line, a clothes photo) */
        /* 31 Dec 2026: the language of the video ('' = the account's), and whether it is worded their way (needs the sheet of studio/talk.js) */
        tongue: LG() && LG().get(o.tongue) ? LG().get(o.tongue).c : '', asMe: o.asMe !== false, scene: o.scene === true /* 31 Dec 2026: B-rolls inside the person's own scene, only when ticked */,
        /* how many B-rolls: null = the number that fits the length; a choice belongs to the video it was made for */
        rolls: typeof o.rolls === 'number' && o.rolls >= 0 && o.rolls <= 8 ? Math.round(o.rolls) : null, rollsOf: String(o.rollsOf || '').slice(0, 80),
        say: C.sayMode(o.say), wear: C.line(o.wear, LIM.wear), wearPic: o.wearPic === true,
        /* 30 Dec 2026: 'talk' or 'text' (nobody speaks), who puts the text on, the clothes of the video, and the place: a photo or a saved one */
        format: o.format === 'text' ? 'text' : 'talk', burn: o.burn !== false, clothes: o.clothes === 'video' ? 'video' : '', placePic: o.placePic === true, where: /^p-[0-9a-f]{8}$/.test(String(o.where)) ? String(o.where) : ''}; }
    return COMP;
  }
  function saveComp(soon) { clearTimeout(compT); var w = function () { try { localStorage.setItem(CKEY, JSON.stringify(comp())); } catch (e) { } }; if (soon) compT = setTimeout(w, 400); else w(); }
  function likeCard() { var id = comp().like; return id ? sw().filter(function (x) { return x && String(x.id) === id && !x.hide && !x.gone; })[0] || null : null; }
  /* the finished video whose next 8 seconds the composer is making ("Continue +8 s") */
  function contOf() { var d = comp().cont ? byId(comp().cont) : null; return d && d.mode === 'video' && d.stage === 'done' && d.scenes.length < LIM.scenesMax ? d : null; }
  function planNow() { var c = comp(), like = !!likeCard(); return C.genPlan({text: c.text, like: like, mode: c.mode, n: c.n || C.genDefaultN(like), faces: faces().length, cont: !!contOf()}); }
  function running() { return drafts().filter(function (d) { return d.run; })[0] || null; }
  function problemText(p) { return p === 'long' ? t('eLong') : p === 'empty' ? t('eEmpty') : p === 'health' ? t('eHealth') : p === 'result' ? t('eResult') : p === 'review' ? t('eReview') : ''; }
  function errText(e) { return e === 'face' ? t('needFace') : e === 'idea' ? t('needIdea') : e === 'next' ? t('eNext') : e === 'long' && !contOf() ? t('eLongAll', {n: LIM.sayWords * LIM.scenesMax}) : problemText(e); }
  /* 30 Dec 2026: a video in which nobody talks. Only a new video of the person's own, never the "+8 s" one */
  function mute() { return comp().format === 'text' && !contOf(); }
  function helper() { var c = W.StudioConnectCore; return c && c.HELPER && c.HELPER.name || ''; }
  function placeholder() { var like = !!likeCard(); if (mute()) return t(like ? 'phTs' : 'phTsIdea'); return contOf() ? t('phCont') : comp().mode === 'photo' ? t(like ? 'phPhotoLike' : 'phPhoto') : t(like ? 'phOr' : route() === 'assistant' ? 'phSay' : 'phIdea'); }   /* 29 Dec 2026: with a "Like this" video the question stands above the box (sayHTML); before: phWords */
  /* 31 Dec 2026 (Emmanuel, with nine boxes on this page at once: "an 8-year-old would not know what to do here ... the bento box style is there to
     simplify things"): three numbered steps, one under the other. A step that is done has a tick, the next one is lit up. */
  function no(n, ok) { return '<span class="rx-no' + (ok ? ' is-ok' : '') + '" aria-hidden="true">' + (ok ? '✓' : n) + '</span>'; }
  function step(n, k, ok, on, a, b, pic, label) {
    return '<button type="button" class="rx-slot rx-step bx-t bx-low bx-k-' + (n === 1 ? 'teal' : 'violet') + (ok ? ' has' : '') + (on ? ' is-next' : '') + (NEED && k.indexOf('"' + NEED + '"') > 0 ? ' is-need' : '') + '" ' + k + ' aria-label="' + esc(label) + '">' + no(n, ok) + '<span class="rx-sotx"><b>' + esc(a) + '</b><small>' + esc(b) + '</small></span>' + pic + '</button>';
  }
  function hasSay() { return C.words(comp().text) > 1 || (!!likeCard() && !contOf()); }
  function slotsHTML() {
    var f = faces(), card = likeCard(), cont = contOf(), plus = '<span class="rx-sq">' + IC.plus + '</span>';
    var you = step(1, 'data-rx="you"', !!f.length, !f.length, t('w1T'), t(!f.length ? 'w1S' : W.StudioScan && !W.StudioScan.has() ? 'w1N' : 'w1D'), f.length ? '<span class="rx-sq" style="background-image:url(data:image/jpeg;base64,' + f[0] + ')"></span>' : plus, t(f.length ? 'gYouA2' : 'gYouA'));
    if (cont) return you + '<div class="rx-slotw"><span class="rx-slot rx-step bx-t bx-low bx-k-violet has" role="img" aria-label="' + esc(t('gContBar')) + '">' + no(2, true) + '<span class="rx-sotx"><b>+8 s</b><small>' + esc(t('gContBar')) + '</small></span><span class="rx-sq" data-file="pic:' + cont.id + ':0"></span></span>' +
      '<button type="button" class="rx-x" data-rx="contOut" aria-label="' + esc(t('gContOut')) + '">' + IC.x + '</button></div>';
    return you + '<div class="rx-slotw">' + step(2, 'data-rx="like"', !!card, !!f.length && !hasSay(), t('w2T'), card ? C.line(card.hook || card.creator || t('gLike'), 60) : t('w2S'), card ? '<span class="rx-sq">' + (S.cover ? S.cover(card) : '') + '</span>' : plus, t(card ? 'gLikeA2' : 'gLikeA')) +
      (card ? '<button type="button" class="rx-x" data-rx="likeOut" aria-label="' + esc(t('gLikeOut')) + '">' + IC.x + '</button>' : '') + '</div><div class="rx-lv">' + (LV() ? LV().html(card) : '') + '</div>';
  }
  /* 31 Dec 2026 (studio/paste-video.js): a link pasted here is read by itself, and its video is chosen */
  function LV() { return W.StudioPasteVideo; }
  /* what most people never need: another sort of video, place, clothes, photo or length. Folded away; everything has a sensible answer already */
  function optsHTML() { return contOf() ? '' : '<div class="bx-g">' + spotSlot() + wearSlot() + '</div>' + (route() === 'assistant' && !mute() ? '<div class="rx-bar rx-set">' + segLen() + '</div>' : '') + (mute() && W.StudioCam && W.StudioCam.setText ? '<button type="button" class="st-quiet rx-camself" data-rx="camSelf">' + esc(t('camSelf')) + '</button>' : ''); }
  /* two sorts, side by side: you talk, or nobody talks and the text says it */
  function sortHTML() {
    if (contOf()) return ''; var on = mute() ? 'text' : 'talk';
    var one = function (k, ic, a, b, hue) { return '<button type="button" class="rx-sort bx-t bx-3 bx-low bx-k-' + hue + '" role="radio" data-rx="sort" data-k="' + k + '" aria-checked="' + (on === k) + '"><span class="bx-i" aria-hidden="true">' + ic + '</span><span class="rx-sotx"><b>' + esc(t(a)) + '</b><small>' + esc(t(b)) + '</small></span></button>'; };
    return '<div class="bx-g rx-sorts" role="radiogroup" aria-label="' + esc(t('fA')) + '">' + one('talk', IC.talk, 'fTalk', 'fTalkS', 'teal') + one('text', IC.aa, 'fText', 'fTextS', 'yellow') + '</div>';
  }
  /* the row under the text box: Video | Photo, the length, what the tap spends, send. The number is exactly what one tap takes.
     27 Dec 2026 (night): with more than one video model on, the chosen model's name stands beside the length as one more chip (a
     tap opens "Which model makes it?"), and the price and send go to a second row where the first is full. On the person's own
     key the number is 0 with a key beside it, and a tap on it shows the key. */
  /* Video | Photo and the length. The assistant's video is as long as its words take: then there is nothing to choose, so it is no button */
  function segLen() {
    var c = comp(), plan = planNow(), photo = plan.mode === 'photo', own = photo ? 0 : needNow(), fix = own > 0 && own === needNow(plan.n % LIM.scenesMax + 1), secs = own || C.secsOf(plan.n, chosen());
    return '<div class="rx-seg" role="group" aria-label="' + esc(t('gModeA')) + '">' + [['video', 'gVideo'], ['photo', 'gPhotoM']].map(function (m) { return '<button type="button" data-rx="mode" data-k="' + m[0] + '" aria-pressed="' + (c.mode === m[0]) + '">' + esc(t(m[1])) + '</button>'; }).join('') + '</div>' +
      (photo ? '' : fix ? '<span class="rx-len is-fix">' + esc(t('gLen', {s: secs})) + '</span>' : '<button type="button" class="rx-len" data-rx="len" aria-label="' + esc(t('gLenA', {s: secs})) + '">' + esc(t('gLen', {s: secs})) + '</button>');
  }
  function barHTML() {
    var c = comp(), cont = contOf(), plan = planNow(), cost = C.genCost(plan, CR, owner()), busy = !!running(), photo = plan.mode === 'photo', m = chosen(), many = models().length > 1, secs = C.secsOf(plan.n, m);
    var seg = cont || mute() ? '' : '<div class="rx-seg" role="group" aria-label="' + esc(t('gModeA')) + '">' + [['video', 'gVideo'], ['photo', 'gPhotoM']].map(function (m) { return '<button type="button" data-rx="mode" data-k="' + m[0] + '" aria-pressed="' + (c.mode === m[0]) + '">' + esc(t(m[1])) + '</button>'; }).join('') + '</div>';
    var len = cont || photo ? '' : '<button type="button" class="rx-len" data-rx="len" aria-label="' + esc(t('gLenA', {s: secs})) + '">' + esc(t('gLen', {s: secs})) + '</button>';
    var pick = many && m ? '<button type="button" class="rx-model" data-rx="model" aria-label="' + esc(t('mChipA', {m: m.name})) + '"><span>' + esc(m.name) + '</span></button>' : '';
    var price = owner() ? '<span class="rx-price is-free" role="img" aria-label="' + esc(t('costFree')) + '">' + esc(t('gFree')) + '</span>'
      : CR && CR.own ? '<button type="button" class="rx-price is-own" data-rx="key" aria-label="' + esc(t('gPriceOwn')) + '">' + IC.key + '<b>' + cost.total + '</b></button>'
      : '<button type="button" class="rx-price" data-am="buy" aria-label="' + esc(CR ? t('gPriceA', {n: cost.total, c: CR.credits}) : t('gPriceA0', {n: cost.total})) + '">' + IC.coin + '<b>' + cost.total + '</b></button>';
    /* 29 Dec 2026: the app's own maker is known to be off. Nobody connected: the two ways that work. Someone connected: the tap sends
       it to them, and the price says what that takes here: nothing. */
    var rt = route();
    if (rt === 'none') return '<button type="button" class="ld-btn ld-btn--primary rx-way" data-rx="connect">' + esc(t('rConnect')) + '</button><button type="button" class="ld-btn ld-btn--glass rx-way" data-rx="filmSelf">' + esc(t('gFilm')) + '</button>';
    /* 31 Dec 2026: one button, and it says what comes next */
    if (rt === 'assistant') return '<button type="button" class="ld-btn ld-btn--primary rx-way rx-wide' + (SENDING ? ' is-off' : '') + '" data-rx="send" data-kb-send' + (SENDING ? ' aria-disabled="true"' : '') + '>' + (SENDING ? SPIN + '<span>' + esc(t('jSending')) + '</span>' : '<span>' + esc(!faces().length ? t('bSelf') : !hasSay() ? t(mute() ? 'bWriteT' : 'bWrite') : t('bNext', {n: helper()})) + '</span>') + '</button>';
    var send = '<button type="button" class="rx-send' + (busy ? ' is-off' : '') + '" data-rx="send" data-kb-send aria-label="' + esc(t(cont ? 'gSendC' : photo ? 'gSendP' : 'gSendV')) + '"' + (busy ? ' aria-disabled="true"' : '') + '>' + IC.send + '</button>';
    return seg + len + pick + (pick ? '<span class="rx-go">' + price + send + '</span>' : '<span class="rx-gap"></span>' + price + send);
  }
  function compHTML() {
    /* 30 Dec 2026 (the bento box; Emmanuel, with a screenshot of this page: "it's even covering something, that's not even supposed to be
       like that"): three equal compartments (who, like which video, which look), one for the words, then the row and ONE big button.
       Nothing is pinned and nothing lies on anything: the page is one tray that scrolls. "New video" stands above it only while
       another video stands on top. */
    return '<div class="bx-h rx-new"><h2>' + esc(sw2('more', 'title')) + '</h2></div><div class="rx-slots" id="rxSlots">' + slotsHTML() + '</div><div class="rx-words bx-t bx-low bx-k-blue"><span id="rxNo3">' + no(3, hasSay()) + '</span><div class="rx-w3"><div class="rx-say" id="rxSay">' + sayHTML() + '</div>' +
      '<textarea class="rx-text" id="rxText" rows="2" maxlength="' + LIM.prompt + '" aria-label="' + esc(t('gTextA')) + '" placeholder="' + esc(placeholder()) + '">' + esc(comp().text) + '</textarea>' +
      '<p class="rx-fine rx-err rx-msg" id="rxMsg" role="status">' + esc(MSG) + '</p></div></div><div class="rx-bar' + barCls() + '">' + barHTML() + '</div><div class="rx-route" id="rxRoute">' + routeHTML() + '</div>' +
      '<details class="ho-more rx-more"><summary>' + esc(t('oMore')) + '</summary><div id="rxSort">' + sortHTML() + '</div><div id="rxOpts">' + optsHTML() + '</div><div id="rxBurn">' + burnHTML() + '</div></details>';
  }
  /* two words the AI videos row has already (studio/ai-shelf.js): "New video", "See all" */
  function sw2(k, fb) { var h = W.StudioShelf; return h && h.t ? h.t(k) : t(fb); }
  function grow() { var f = D.getElementById('rxText'); if (!f) return; f.style.height = 'auto'; f.style.height = Math.min(Math.max(f.scrollHeight, 52), 116) + 'px'; }
  /* the text box itself is never drawn again while the screen is open (the keyboard and what is being typed stay); the rest is */
  function paintBar() { var b = body('gen'), bar = b && b.querySelector('.rx-bar'), m = b && b.querySelector('#rxMsg'), f = b && b.querySelector('#rxText'); if (!bar) return; bar.className = 'rx-bar' + barCls(); var sy = b.querySelector('#rxSay'), ro = b.querySelector('#rxRoute'), sh = sayHTML(), rh = routeHTML(), bu = b.querySelector('#rxBurn'), bh = burnHTML(), so = b.querySelector('#rxSort'), oh = sortHTML(), op = b.querySelector('#rxOpts'), ph = optsHTML(), n3 = b.querySelector('#rxNo3'); if (op && op.__h !== ph) { op.innerHTML = ph; op.__h = ph; fillAll(op); } if (n3) n3.innerHTML = no(3, hasSay()); if (bu && bu.__h !== bh) { bu.innerHTML = bh; bu.__h = bh; } if (so && so.__h !== oh) { so.innerHTML = oh; so.__h = oh; } if (sy && sy.__h !== sh) { var ks = LG() && LG().keep ? LG().keep('rxLang') : null; sy.innerHTML = sh; sy.__h = sh; if (ks) LG().back('rxLang', ks); } if (ro && ro.__h !== rh) { ro.innerHTML = rh; ro.__h = rh; } var h = barHTML(); if (bar.__h !== h) { bar.innerHTML = h; bar.__h = h; }   /* a tap on send is not lost to a redraw while typing */ if (m) m.textContent = MSG; if (f) f.placeholder = placeholder(); }
  function paintComp() { var b = body('gen'), sl = b && b.querySelector('#rxSlots'); if (!sl) return; sl.innerHTML = slotsHTML(); fillAll(sl); paintBar(); }
  function setText(v) { comp().text = v; var f = D.getElementById('rxText'); if (f) f.value = v; saveComp(); grow(); paintBar(); }
  function say(msg, need) { MSG = msg || ''; NEED = need || ''; paintComp(); }

  /* ---------------- 29 Dec 2026: who makes it, the words, the look (DECISIONS.md "Make a video: always a way that works") ----------------
     The app's own maker can be off (no key, or the key's provider refuses it). The room knows it before the tap where it can: the
     server lists no model, the server's own note of the last refusal (ai-media "models": off), or this phone met it in the last two
     hours (OFFK). Then the main button is a way that works: the person's connected assistant (a job through studio/connect.js, no
     credits here), or, with nobody connected, "Connect my assistant" and "Film it myself". The maker itself is untouched. */
  var OFFK = 'lowi.studio.remix.off.v1', LINKS = 0, JOBS = [], CURJ = '', SENDING = false, SAYNO = false, jobT = 0;
  function CN() { return W.StudioConnect || {}; }
  function offNote() { var raw = ''; try { raw = localStorage.getItem(OFFK) || ''; } catch (e) { } return raw ? C.offMemo(raw) : null; }
  function offSet(what) { try { localStorage.setItem(OFFK, JSON.stringify({at: Date.now(), what: what === 'video' ? 'video' : 'all'})); } catch (e) { } }
  function offClear() { OFFSRV = []; try { localStorage.removeItem(OFFK); } catch (e) { } }
  function makerOff(mode) {
    var photo = (mode || comp().mode) === 'photo', n = offNote(), m = chosen();
    if (CR && CR.own) return false;                        /* the person's own key makes it */
    if (NOKEY) return true;                                /* no key at all */
    if (n && (n.what === 'all' || !photo)) return true;    /* this phone met it */
    return OFFSRV.some(function (x) { return x && (x.what !== 'video' || !photo) && C.offOf([x], m); });
  }
  /* 29 Dec 2026, later: with the hand-off (studio/handoff.js) nobody has to be connected first: the tap makes the job and the next
     page is two taps to the person's assistant. So the maker being off always leads to the assistant, never to "connect first". */
  function HO() { return W.StudioHandoff || null; }
  function hw(k, fb) { var h = HO(); return h ? h.word(k) : t(fb); }
  /* the app's own maker knows neither the silent sort nor a photo of the place: those always go to the person's helper */
  function onlyHelper() { var c = comp(); return !!HO() && (mute() || c.placePic || !!c.where || (c.clothes === 'video' && !!likeCard())); }
  function route(mode) { if (contOf()) return 'app'; if (!mode && onlyHelper()) return 'assistant'; return C.routeOf({off: makerOff(mode), own: !!(CR && CR.own), links: LINKS, first: HO() ? 'assistant' : ''}); }
  function barCls() { return route() !== 'app' ? ' is-two is-way' : models().length > 1 ? ' is-two' : ''; }
  function recheckHTML() { return owner() && !HO() ? '<button type="button" class="st-quiet rx-recheck" data-rx="recheck">' + esc(t('rRecheck')) + '</button>' : ''; }
  function routeHTML() { var r = route(); return r === 'app' ? '' : (r === 'assistant' ? '' : '<p class="rx-fine">' + esc(t('rNone')) + '</p>') + (r === 'assistant' && W.StudioPlan && (mute() || comp().mode === 'video') ? W.StudioPlan.lineHTML(needNow()) : '') + recheckHTML(); }
  /* 30 Dec 2026: about how many seconds the finished video will have (studio/plan.js says what that is of the week): the same sum the server does */
  function needNow(n) { var X = W.StudioConnectCore; try { return X && X.talkSec ? X.talkSec(bodyNow(n)) : 0; } catch (e) { return 0; } }
  /* what goes to the assistant, from what stands on the page now */
  function bodyNow(n) {
    var c = comp(), card = likeCard();
    return C.talkJob({text: c.text, say: sayNow(), card: card, thumb: thumbFor(card), words: card ? C.wordsOf(card) : null, wear: c.wear, wearPic: c.wearPic, lang: tongueNow().lang, language: tongueNow().language, turn: !!c.tongue, asMe: c.asMe, scene: c.scene, rolls: rollsAt() ? rollsNow(rollsAt()) : undefined, n: n || planNow().n, topic: C.styleOf(acc(), L).niche, make: mute() ? 'video' : c.mode, format: mute() ? 'text' : '', burn: c.burn, clothes: c.clothes, placePic: c.placePic, where: c.where});
  }
  function loadLinks(fresh) { var c = CN(); if (!c.links) return Promise.resolve(0); return c.links(fresh).then(function (n) { if (n !== LINKS) { LINKS = n; paint(); } return n; }); }
  /* 29 Dec 2026, night: a preview that came back is something to look at, like a finished video; the OK is given on the hand-off page */
  function jobDone(j) { return j.state === 'ready' || j.state === 'official_ready' || j.state === 'preview_ready'; }
  function jobBy(id) { return JOBS.filter(function (j) { return j.id === id; })[0] || null; }
  function loadJobs() {
    var c = CN(); clearTimeout(jobT); if (!c.jobList) return Promise.resolve();
    return c.jobList().then(function (r) {
      if (r.ok) { JOBS = r.jobs.filter(function (j) { return j && j.kind === 'talk_video'; }); if (CURJ && !jobBy(CURJ)) CURJ = ''; paintStage(); }
      /* while one is still with the assistant and this page is open, it is asked again, quietly, twice a minute */
      if (P.get('rx') && JOBS.some(function (j) { return !jobDone(j); })) jobT = setTimeout(loadJobs, 30000);
    });
  }
  /* the question above the text box when a "Like this" video is chosen: the same words in my language, or my own version. Typing wins. */
  function sayOn() { return !!likeCard() && !contOf() && (mute() || comp().mode === 'video'); }
  function sayCan() { var card = likeCard(); return !!card && (C.enough(C.wordsOf(card)) || (mute() && C.words(C.wordsOf(card).onscreen) > 1) || !!C.linkOf(card.link)); }
  function sayNow() { var c = comp(); return C.words(c.text) > 0 ? 'typed' : sayOn() && c.say === 'same' && sayCan() ? 'same' : 'own'; }
  function sayHTML() { return sayIn() + moreSay(); }
  function sayIn() {
    if (!sayOn()) return contOf() || (!mute() && comp().mode === 'photo') ? '' : '<p class="rx-sayq">' + esc(t(mute() ? 'tsQ' : 'sayQ')) + '</p>';
    var m = sayNow(), can = sayCan();
    var opt = function (k, label) { return '<button type="button" class="rx-opt" role="radio" data-rx="sayMode" data-k="' + k + '" aria-checked="' + (m === k) + '"' + (k === 'same' && !can ? ' aria-disabled="true"' : '') + '>' + esc(label) + '</button>'; };
    /* the silent sort: the text of the video itself stands there, so everyone sees what is copied */
    var mt = mute(), w = C.wordsOf(likeCard()), on = C.line(w.onscreen || w.transcript, 170), has = mt && on ? '<p class="rx-fine rx-has">' + esc(t('tsHas', {t: on + ((w.onscreen || w.transcript).length > on.length + 4 ? ' …' : '')})) + '</p>' : '';
    if (mt) return '<p class="rx-sayq" id="rxSayQ">' + esc(t('tsQ')) + '</p>' + has + '<div class="rx-opts" role="radiogroup" aria-labelledby="rxSayQ">' + opt('same', t('tsSame')) + opt('own', t('sayOwn')) + '</div>' +
      (m === 'typed' || (SAYNO && !can) || (m === 'same' && !on) ? '<p class="rx-fine rx-sayn is-plain" role="status">' + esc(m === 'typed' ? t('tsTyped') : m === 'same' ? t('tsRead', {n: helper()}) : t('sayNoWords')) + '</p>' : '');
    return '<p class="rx-sayq" id="rxSayQ">' + esc(t('sayQ')) + '</p><div class="rx-opts" role="radiogroup" aria-labelledby="rxSayQ">' + opt('same', t('saySame')) + opt('own', t('sayOwn')) + '</div>' +
      '<p class="rx-fine rx-sayn' + (m === 'typed' || (SAYNO && !can) ? '' : ' is-plain') + '" role="status">' + esc(m === 'typed' ? t('sayTyped') : SAYNO && !can ? t('sayNoWords') : t(m === 'same' ? 'saySameS' : 'sayOwnS')) + '</p>';
  }
  /* 31 Dec 2026 (Emmanuel: "no option here for me to translate it ... German, Spanish, Japanese were the main options, or a different
     language ... optionally I can also make it sound like me"): both stand right under the words. */
  var LGOPEN = false;
  function tongue() { return comp().tongue || outLang(); }
  function tongueNow() { var w = LG() && LG().wire ? LG().wire(tongue()) : outLang(), core = /^(en|de|es)$/.test(w); return {lang: core ? w : outLang(), language: core ? '' : w}; }
  function moreSay() { return (route() === 'assistant' && !contOf() && (mute() || comp().mode === 'video')) ? tongueHTML() + asMeHTML() + rollHTML() : ''; }
  /* 31 Dec 2026 (late, Emmanuel: "a user choice, made with tick boxes before anything is generated"): how the B-rolls of the chosen video are
     made. One of the two is always ticked; a video that is known to have none asks nothing */
  /* 31 Dec 2026 (13:30, Emmanuel: "select how many B-rolls I want ... recommend me how many based on the seconds"): the length without asking
     bodyNow() for the number again; 0: nothing to go by yet */
  var ROLLING = false;
  function rollsAt() { if (ROLLING || mute() || comp().mode === 'photo' || contOf() || route() !== 'assistant') return 0; ROLLING = true; try { return needNow() || 0; } finally { ROLLING = false; } }
  function rollsNow(sec) { var X = W.StudioConnectCore, c = comp(); return c.rolls != null && c.rollsOf === c.like ? Math.min(c.rolls, X.rollMax(sec)) : X.rollTip(sec); }
  function rollHTML() {
    var X = W.StudioConnectCore, sec = rollsAt(); if (!sec || !X || !X.rollTip) return ''; var on = comp().scene, n = rollsNow(sec), tip = X.rollTip(sec), i, nums = '';
    for (i = 0; i <= X.rollMax(sec); i++) nums += '<button type="button" class="rx-opt rx-rn' + (i === tip ? ' is-tip' : '') + '" role="radio" data-rx="rolls" data-k="' + i + '" aria-checked="' + (i === n) + '">' + (i || esc(t('rlNone'))) + '</button>';
    var pick = '<p class="rx-sayq rx-lgq" id="rxRollN">' + esc(t('rlN')) + '</p><div class="rx-opts rx-rns" role="radiogroup" aria-labelledby="rxRollN" aria-describedby="rxRollT">' + nums + '</div><p class="rx-fine" id="rxRollT">' + esc(t('rlTip', {s: sec, n: tip}) + (n ? ' ' + t('rlSay', {n: helper()}) : '')) + '</p>'; if (!n) return pick;
    var row = function (k, is, a, b) { return '<button type="button" class="rx-opt rx-amb" role="radio" data-rx="roll" data-k="' + k + '" aria-checked="' + is + '"><i aria-hidden="true">' + (is ? '✓' : '') + '</i><span><b>' + esc(t(a)) + '</b><small>' + esc(t(b)) + '</small></span></button>'; };
    return pick + '<p class="rx-sayq rx-lgq" id="rxRollQ">' + esc(t('rlQ')) + '</p><div class="rx-rolls" role="radiogroup" aria-labelledby="rxRollQ">' + row('classic', !on, 'rlC', 'rlCS') + row('scene', on, 'rlI', 'rlIS') + '</div>';
  }
  function tongueHTML() {
    var G = LG(); if (!G || !G.html) return ''; var on = tongue(), l = [outLang(), 'de', 'es', 'ja', 'en'].filter(function (c, i, a) { return a.indexOf(c) === i; }); if (l.indexOf(on) < 0) l.unshift(on);
    var chip = function (c) { var o = G.get(c); return '<button type="button" class="rx-opt rx-lg" role="radio" data-rx="tongue" data-l="' + esc(c) + '" aria-checked="' + (c === on) + '"><span lang="' + esc(c) + '">' + esc(G.name(c, L)) + '</span></button>'; };
    return '<p class="rx-sayq rx-lgq" id="rxLgQ">' + esc(t('lgQ')) + '</p><div class="rx-opts rx-lgs" role="radiogroup" aria-labelledby="rxLgQ">' + l.map(chip).join('') + '<button type="button" class="rx-opt rx-lg" data-rx="tongueMore" aria-expanded="' + LGOPEN + '">' + esc(t('lgMore')) + ' …</button></div>' + (LGOPEN ? '<div class="rx-lgin">' + G.html({id: 'rxLang', attr: 'data-rx="tongue"', on: on, title: t('lgFind')}) + '</div>' : '');
  }
  function asMeHTML() {
    var K = W.StudioTalk; if (!K || sayNow() === 'typed') return ''; var has = K.has(), on = has && comp().asMe;
    return '<div class="rx-am"><button type="button" class="rx-opt rx-amb" data-rx="asMe"' + (has ? ' role="switch" aria-checked="' + on + '"' : '') + '><i aria-hidden="true">' + (on ? '✓' : has ? '' : '+') + '</i><span><b>' + esc(t('amT')) + '</b><small>' + esc(t(has ? on ? 'amOn' : 'amOff' : K.running() ? 'amWait' : 'amNew', {n: helper()})) + '</small></span></button>' + (has ? '<button type="button" class="st-quiet rx-amsee" data-rx="talkSee">' + esc(t('amSee')) + ' ›</button>' : '') + '</div>';
  }
  /* who puts the text on the silent video: the helper, or the person with the Studio's own text tool (studio/video-machine.js) */
  function burnHTML() {
    if (!mute()) return ''; var c = comp();
    var opt = function (k, label) { return '<button type="button" class="rx-opt" role="radio" data-rx="burn" data-k="' + k + '" aria-checked="' + (c.burn === (k === 'help')) + '">' + esc(label) + '</button>'; };
    return '<div class="rx-words bx-t bx-low bx-k-yellow"><p class="rx-sayq" id="rxBurnQ">' + esc(t('bQ')) + '</p><div class="rx-opts" role="radiogroup" aria-labelledby="rxBurnQ">' + opt('help', t('bHelp', {n: helper()})) + opt('me', t('bMe')) + '</div><p class="rx-fine rx-sayn is-plain">' + esc(t(c.burn ? 'bHelpS' : 'bMeS')) + '</p></div>';
  }
  /* 30 Dec 2026: place and clothes are a compartment each and say in words what they are set to (before: one, "Look", with a line and a
     photo of clothes). Nothing chosen: the place of the video, the clothes of the selfie. */
  function MEP() { var m = W.StudioMe; return m && m.places ? m.places() : {list: [], on: ''}; }
  function spotSay() {
    var c = comp(), l = MEP(), w = l.list.filter(function (x) { return x.id === c.where; })[0], on = l.list.filter(function (x) { return x.id === l.on; })[0];
    return c.placePic ? t('yPic') : w ? w.name : likeCard() ? t('asVid') : on ? on.name : t(c.where ? 'pSaved' : 'pNone');
  }
  function dressSay() { var c = comp(), w = C.wearOf(c.wear); return c.wearPic ? t('yPic') : w ? w : c.clothes === 'video' && likeCard() ? t('asVid') : t('cSelf'); }
  function mini(k, hue, pic, icon, name, val) {
    return '<button type="button" class="rx-mini bx-t bx-low bx-3 bx-k-' + hue + '" data-rx="' + k + '" aria-label="' + esc(name + ': ' + val) + '"><span class="' + (pic ? 'rx-mp" data-file="' + pic : 'bx-i') + '" aria-hidden="true">' + (pic ? '' : icon) + '</span><span class="rx-sotx"><b>' + esc(name) + '</b><small>' + esc(val) + '</small></span></button>';
  }
  function spotSlot() { return mini('spot', 'amber', comp().placePic ? 'place:comp' : '', IC.pin, t('pSlot'), spotSay()); }
  function wearSlot() { return mini('wear', 'pink', comp().wearPic ? 'wear:comp' : '', IC.shirt, t('cSlot'), dressSay()); }
  /* one choice: its picture, its name, a tick on the one that counts */
  function choice(k, on, pic, name, sub, id) {
    return '<button type="button" class="rx-choice bx-t bx-low' + (on ? ' is-on' : '') + '" data-rx="' + k + '"' + (id ? ' data-id="' + esc(id) + '"' : '') + ' aria-pressed="' + !!on + '"><span class="rx-cp" aria-hidden="true"' + (pic.at || '') + '>' + (pic.html || '') + '</span><span class="rx-sotx"><b>' + esc(name) + '</b>' + (sub ? '<small>' + esc(sub) + '</small>' : '') + '</span>' + (on ? '<span class="rx-ctick" aria-hidden="true">' + IC.ok + '</span>' : '') + '</button>';
  }
  function likePic() { var card = likeCard(); return {html: card && S.cover ? S.cover(card) : ''}; }
  function ownPic(key, on, k, out, name, sub, icon) {
    return choice(k, on, on ? {at: ' data-file="' + key + '"'} : {html: icon}, name, on ? '' : sub) + (on ? '<div class="rx-two"><button type="button" class="ld-btn ld-btn--glass" data-rx="' + k + '">' + esc(t('picNew')) + '</button><button type="button" class="ld-btn ld-btn--glass" data-rx="' + out + '">' + esc(t('picOut')) + '</button></div>' : '');
  }
  function spotHTML() {
    var c = comp(), like = !!likeCard(), l = MEP(), def = !c.placePic && !c.where;
    return q(t('pQ'), like ? t('pS') : '') + '<div class="rx-choices bx-k-amber">' + (like ? choice('spotLike', def, likePic(), t('asVid')) : '') + ownPic('place:comp', c.placePic, 'spotPic', 'spotOut', t('pMine'), t('pMineS'), IC.plus) +
      l.list.map(function (x) { return choice('spotMe', c.where ? c.where === x.id : !like && !c.placePic && l.on === x.id, x.pic ? {at: ' style="background-image:url(&quot;' + esc(x.pic) + '&quot;)"'} : {html: IC.pin}, x.name, '', x.id); }).join('') + '</div><p class="rx-fine rx-err" id="rxSpotErr" role="status"></p>' + foot(primary('spotOk', t('lookDone')));
  }
  function wearHTML() {
    var c = comp(), like = !!likeCard(), f = faces(), typed = !!C.wearOf(c.wear), vid = like && c.clothes === 'video' && !c.wearPic && !typed;
    return q(t('cQ')) + '<div class="rx-choices bx-k-pink">' + choice('wearSelf', !c.wearPic && !typed && !vid, f.length ? {at: ' style="background-image:url(data:image/jpeg;base64,' + f[0] + ')"'} : {html: IC.shirt}, t('cSelf')) +
      (like ? choice('wearLike', vid, likePic(), t('asVid')) : '') + ownPic('wear:comp', c.wearPic, 'wearPic', 'wearPicOut', t('cMine'), t('lookPicS'), IC.plus) + '</div>' +
      '<section class="rx-part bx-t bx-low bx-k-pink"><label class="rx-lab" for="rxWear">' + esc(t('cSay')) + '</label><input class="rx-in" id="rxWear" type="text" maxlength="' + LIM.wear + '" autocomplete="off" enterkeyhint="done" placeholder="' + esc(t('cPh')) + '" value="' + esc(c.wear) + '"><p class="rx-fine rx-err" id="rxWearErr" role="status"></p></section>' + foot(primary('wearOk', t('lookDone')));
  }
  function paintWear() { var b = body('wear'); if (b) { b.innerHTML = wearHTML(); fillAll(b); } }
  function paintSpot() { var b = body('spot'); if (b) { b.innerHTML = spotHTML(); fillAll(b); } }
  function pageWear() { page('wear', null, wearHTML(), {after: fillAll, onClose: function () { var c = comp(); c.wear = C.wearOf(c.wear); saveComp(); paintComp(); }}); }
  function pageSpot() { page('spot', null, spotHTML(), {after: fillAll, onClose: paintComp}); var m = W.StudioMe; if (m && m.known) m.known().then(paintSpot, function () { }); }
  /* a photo of clothes or of a place, kept on this phone as text until the video is sent */
  function keepPic(key, max, err, then) {
    var a = AM(), no = function () { var e = D.getElementById(err); if (e) e.textContent = t('faceFail'); }; if (!a.b64 || !a.pick) return;
    a.pick('image/*', '').then(function (fl) { return fl ? a.b64(fl, max) : ''; }).then(function (p) { if (!p) return; return put(key, p).then(function () { then(comp()); saveComp(); paintWear(); paintSpot(); paintComp(); }); }).catch(no);
  }
  function wearPic() { keepPic('wear:comp', 900, 'rxWearErr', function (c) { c.wearPic = true; c.wear = ''; c.clothes = ''; }); }
  function spotPic() { keepPic('place:comp', 1280, 'rxSpotErr', function (c) { c.placePic = true; c.where = ''; }); }
  function wearOk() { var c = comp(), v = C.line(c.wear, LIM.wear), e = D.getElementById('rxWearErr'); if (v && !C.wearOf(v)) { if (e) e.textContent = t('lookBad'); return; } P.close('rx-wear'); }
  /* the job a connected assistant gets (studio/connect.js jobSend does the sending: this file asks no server itself): the words of
     it in the body, the person's photo and the clothes photo beside it. A photo that did not arrive takes the job back. */
  function sendJob(body, wearKey) {
    var c = CN(), f = faces()[0]; if (!c.jobSend || !f) return Promise.reject(new Error('fail'));
    return Promise.all([wearKey && body.wearPic ? get(wearKey) : null, body.placePic ? get('place:comp') : null]).then(function (g) {
      var look = asFile(g[0]), spot = asFile(g[1]); if (!look) body.wearPic = false; if (!spot) delete body.placePic;
      return c.jobSend(body, {'you.jpg': toBlob(f, 'image/jpeg'), 'look.jpg': look, 'place.jpg': spot});
    }).then(function (id) { return {id: id, title: body.title}; });
  }
  function jobErr(e) {
    var m = String(e && e.message || '');
    if (m === 'members_only' || m === 'sign_in') { if (AM().why) AM().why(e); return ''; }
    if (m === 'no_link') { LINKS = 0; loadLinks(true); return t('jNoLink'); }
    return t(m === 'full' ? 'jFull' : 'jFail');
  }
  /* back from the hand-off page: whatever happened there (sent, video came back, deleted) shows in the room */
  function handBack() { SENDING = false; LAST = ''; loadJobs(); paint(); }
  function jobHand(j) { if (HO() && j) HO().open({job: j.id, onClose: handBack, onGone: handBack}); }
  function jobSent(r) { CURJ = r.id; CUR = ''; SURE = ''; JOBS = [{id: r.id, kind: 'talk_video', state: 'queued', title: r.title, files: []}].concat(JOBS.filter(function (j) { return j.id !== r.id; })); LAST = ''; paint(); toTop(); loadJobs(); }
  /* 29 Dec 2026, night: whose voice speaks is known before a talking video is sent (studio/me.js asks once, then never again) */
  function voiced(mode, off, go, place) {
    var me = W.StudioMe; if (!me || mode === 'photo') return go();
    me.ready({face: false, place: place === true}).then(function (r) { if (r) go(); else off(); });
  }
  /* the picture of the "Like this" video: the assistant sees with it where it was filmed and how close the camera is */
  function thumbFor(card) { return card && S.thumb ? S.thumb(card) : ''; }
  function sendAsst() {
    var c = comp(), f = D.getElementById('rxText'), card = likeCard(), plan = planNow();
    if (SENDING || !gate()) return;
    if (!faces().length) { say('', 'you'); return pageYou(); }      /* 31 Dec 2026: the button says "Add your selfie", so it opens that */
    if (LV() && LV().busy()) return say(LV().wait());
    if (plan.err && ['face', 'long', 'next'].indexOf(plan.err) < 0) { say(errText(plan.err)); if (f) f.focus(); return; }
    var body = bodyNow();
    if (!body.like && C.words(body.text) < 2) { say(t(mute() ? 'needTs' : 'needIdea')); if (f) f.focus(); return; }
    SENDING = true; MSG = ''; NEED = ''; paintComp(); if (f) f.blur();
    var mk = function () { return sendJob(body, c.wearPic ? 'wear:comp' : '').then(function (r) { SENDING = false; c.text = ''; saveComp(); if (f) f.value = ''; grow(); jobSent(r); return r.id; }, function (e) { SENDING = false; paintComp(); throw e; }); };
    voiced(mute() ? 'photo' : c.mode, function () { SENDING = false; paintComp(); }, function () { if (HO()) return HO().open({make: mk, onClose: handBack, onGone: handBack});
      mk().catch(function (e) { say(jobErr(e)); }); }, !card && !c.wear && !c.placePic && !c.where);      /* where it is filmed: like in the video, or as typed; else it is asked once */
  }
  /* the same video with the person's own camera: it opens with the text in place */
  function camSelf() {
    var c = comp(), card = likeCard(), w = card ? C.wordsOf(card) : null, x = c.text || (w ? w.onscreen || w.transcript : ''); if (C.words(x) < 2) return say(t('needTs'));
    try { W.StudioCam.setText(C.text(x, LIM.prompt)); W.location.href = W.location.pathname; } catch (e) { }
  }
  /* an entry the app's own maker could not make goes to the assistant as it stands: its words where it has some, its video, its look */
  function toAsst(d) {
    if (SENDING || !gate()) return;
    if (!faces().length) { tell(t('needFace')); return pageYou(); }
    var card = d.src.id ? sw().filter(function (x) { return x && String(x.id) === d.src.id; })[0] : null, said = d.scenes.map(function (x) { return x.say; }).filter(Boolean).join(' ');
    var body = C.talkJob({text: said || (d.typed ? d.prompt : ''), say: d.sayMode, card: d.src.id || d.src.link ? {id: d.src.id, link: d.src.link, creator: d.src.creator, hook: card && card.hook} : null, thumb: thumbFor(card), seen: d.read, words: d.words,
      wear: d.wear, wearPic: d.wearPic, lang: outLang(), n: d.n, topic: d.topic, make: d.mode});
    if (!body.like && C.words(body.text) < 2) body.text = C.line(d.prompt, LIM.prompt);
    SENDING = true; paintStage(); paintBar();
    var mk = function () { return sendJob(body, d.wearPic ? 'wear:' + d.id : '').then(function (r) { SENDING = false; if (!made(d)) dropDraft(d); jobSent(r); return r.id; }, function (e) { SENDING = false; LAST = ''; paint(); throw e; }); };
    voiced(d.mode, function () { SENDING = false; LAST = ''; paint(); }, function () { if (HO()) return HO().open({make: mk, onClose: handBack, onGone: handBack});
      mk().catch(function (e) { tell(jobErr(e)); }); }, !d.src.id && !d.src.link && !d.wear);
  }
  function jobSave(j) {
    var fl = (j.files || []).filter(function (x) { return x && x.url; }), f = fl.filter(function (x) { return x.of === 'official'; })[0] || fl.filter(function (x) { return x.kind === 'video'; })[0] || fl[0], c = CN(); if (!f || !c.fileBlob) return tell(t('gone'));
    c.fileBlob(f.url).then(function (b) {
      var a = D.createElement('a'), u = URL.createObjectURL(b); a.href = u; a.download = f.name || (f.kind === 'video' ? 'video.mp4' : 'photo.jpg'); D.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(u); }, 60000);
    }, function () { tell(t('gone')); });
  }
  function jobDrop(j) {
    if (!twice('jdrop:' + j.id, function () { LAST = ''; paintStage(); })) return;
    JOBS = JOBS.filter(function (x) { return x !== j; }); if (CURJ === j.id) CURJ = ''; LAST = ''; paintStage();
    if (CN().jobDelete) CN().jobDelete(j.id).then(function (ok) { if (!ok) loadJobs(); });
  }
  /* "Film it myself" with nothing made yet: the typed words become the shots, and the Studio's own camera films them */
  function filmSelf() {
    var c = comp(), f = D.getElementById('rxText'); if (f) c.text = C.text(f.value, LIM.prompt); saveComp();
    var p = C.genParse(c.text, true), sy = p.say, bad = sy ? C.sayProblem(sy) : '';
    if (C.words(sy) < 2) { say(t('filmNeed')); if (f) f.focus(); return; }
    if (bad && bad !== 'long') { say(problemText(bad)); if (f) f.focus(); return; }
    var parts = C.genSplit(sy, 1); if (!parts) { say(errText('long')); if (f) f.focus(); return; }
    var card = likeCard(), plan = {mode: 'video', n: parts.length, say: parts, idea: p.idea || '', topic: ''};
    var d = C.genNew({plan: plan, text: c.text, src: srcOf(card), words: card ? C.wordsOf(card) : null, topic: C.styleOf(acc(), L).niche});
    if (!d) return say(t('filmNeed'));
    d.run = false; drafts().unshift(d); save(d); CUR = d.id; CURJ = ''; c.text = ''; saveComp(); MSG = ''; NEED = ''; if (f) { f.value = ''; f.blur(); } grow(); paint(); pageFilm(d);
  }
  /* "Connect my assistant": the Connect page (studio/connect.js). When it has gone again, the room asks once more who is connected. */
  var connT = 0;
  function connect() {
    var c = CN(); if (!c.open) return; c.open(); clearTimeout(connT); var n = 0;
    var look = function () { if (!P.get('rx') || ++n > 600) return; if (P.get('connect')) { connT = setTimeout(look, 1000); return; } loadLinks(true); loadJobs(); };
    connT = setTimeout(look, 1000);
  }
  /* the owner switched the maker on: what was remembered is forgotten here and on the server, and the list of models is asked again */
  function recheck() { offClear(); NOKEY = false; LAST = ''; paint(); loadML(true); }

  /* ---------------- above the composer: what was made ---------------- */
  var CUR = '', ALL = false, SURE = '', JOIN = '', EDIT = null, LAST = '', SOUND = '';   /* CUR: the entry that is shown; SOUND: the one whose sound is on; EDIT: {id, p}: the pauses are being cut and the captions set */
  /* 30 Dec 2026: what stands on top is what is being made, what was just made or stopped, or the one tapped under "Earlier". Nothing of
     that: the page starts with the new video (before: the newest old one stood on top, with a second "Send" button). */
  function shown() { return byId(CUR) || running() || null; }
  /* what it took over from the "Like this" video: how it talks, and how many moves of the body were noted */
  function learned(d) { if (!liked(d)) return ''; var v = C.voiceLine(d.read.voice, L), n = d.read.moves.length; return '<p class="rx-fine rx-learn">' + esc(n ? t('gLearn', {v: v, n: n}) : t('gLearn0', {v: v})) + '</p>'; }
  function nowLine(d) { return EDIT && EDIT.id === d.id ? t('editing', {p: EDIT.p}) : C.genLine(d, L); }
  /* stopped before any picture came: the frame is small (on a low screen it is not there), so the line, its button and the small
     actions stand above the composer */
  function bare(d) { return !d.run && !(d.scenes[0] && d.scenes[0].pic === 'ok') && !(d.stage === 'done' && d.mode === 'video'); }
  function boxHTML(d) {
    var has = d.scenes[0] && d.scenes[0].pic === 'ok', vid = d.stage === 'done' && d.mode === 'video';
    /* 29 Dec 2026: nothing made and nothing being made: no frame at all (before: a small empty frame with a play icon). While the
       first picture is being made the frame is where it will stand, with a picture sign, never a play sign. */
    if (bare(d)) return '';
    return '<div class="rx-box' + (d.run ? ' is-busy' : '') + '">' + (vid ? '<video class="rx-video" playsinline loop preload="auto" data-rx="sound" aria-label="' + esc(t('gDone')) + '"' + (d.joined === 'yes' ? '' : ' data-seq="0"') + '></video>'
      : has ? '<img alt="' + esc(t(d.mode === 'photo' ? 'gDoneP' : 'gPic1')) + '"' + fileAttr('pic:' + d.id + ':0') + '>' : '<span class="rx-wait" aria-hidden="true">' + IC.pic + '</span>') + '</div>';
  }
  function chip(k, label, o) { o = o || {}; return '<button type="button" class="ld-chip' + (o.cls ? ' ' + o.cls : '') + '" data-rx="' + k + '"' + (o.pressed != null ? ' aria-pressed="' + o.pressed + '"' : '') + (o.off ? ' disabled' : '') + (o.label ? ' aria-label="' + esc(o.label) + '"' : '') + '>' + esc(label) + '</button>'; }
  /* the same request once more: what it would make and spend */
  function againPlan(d) { return C.genPlan({text: d.prompt, like: !!(d.src.id || d.src.link), mode: d.mode, n: d.n, faces: faces().length}); }
  /* the small actions under a video or photo; each one that spends says how much */
  function actsHTML(d) {
    var done = d.stage === 'done', photo = d.mode === 'photo', busy = !!running(), sure = SURE === 'drop:' + d.id, ed = EDIT && EDIT.id === d.id, l = [];
    if (done && photo) l.push(chip('move', t('gMove') + credLabel(C.price(CR).video), {off: busy}));
    if (done) l.push(chip('again', t('again') + credLabel(C.genCost(againPlan(d), CR, false).total), {off: busy}));
    if (done && !photo && d.scenes.length < LIM.scenesMax && !makerOff('video')) l.push(chip('cont', t('gCont'), {off: busy}));   /* 30 Dec 2026: only where the person's own key can make them */
    if (!photo && d.scenes.length && !d.run) l.push(chip('words', t('gWords')), chip('film', t('gFilm')));
    if (done && !photo) l.push(chip('sound', t('gSound'), {pressed: SOUND === d.id}));
    if (done && !photo && d.joined === 'yes' && d.edit === 'yes') l.push(chip('cap', ed ? t('capBusy', {p: EDIT.p}) : t('capT'), {pressed: d.cap !== false, off: !!EDIT, label: ed ? '' : t(d.cap !== false ? 'capOnA' : 'capOffA')}));
    if (done && !photo && d.joined === 'yes' && W.StudioVM && W.StudioVM.add) l.push(chip('toStudio', t('gEditor')));
    l.push(chip('drop', sure ? t('delQ') : t('del'), {cls: 'rx-del' + (sure ? ' is-sure' : '')}));
    return l.join('');
  }
  /* 29 Dec 2026: the app's own maker is off, and it is known: no red line and no "Try again" that cannot work. One calm line and the
     way that works: the connected assistant, or connecting one. The small actions below keep "Film it myself". */
  function wayHTML(d, code, rt) {
    return '<p class="rx-now rx-calm" role="status">' + esc(rt === 'assistant' && HO() ? hw('hoLeadJob', 'rAsst') : C.isOff(code) ? t(code === 'offv' ? 'fOffV' : 'rOff') : t(rt === 'assistant' ? 'rAsst' : 'rNone')) + '</p>' +
      '<div class="rx-two">' + (rt === 'assistant' ? '<button type="button" class="ld-btn ld-btn--primary' + (SENDING ? ' is-off' : '') + '" data-rx="toAsst"' + (SENDING ? ' aria-disabled="true"' : '') + '>' + (SENDING ? SPIN + '<span>' + esc(t('jSending')) + '</span>' : esc(hw('hoT', 'rSendA'))) + '</button>'
        : '<button type="button" class="ld-btn ld-btn--primary" data-rx="connect">' + esc(t('rConnect')) + '</button>') + '</div>' +
      (rt === 'assistant' && (HO() || C.isOff(code)) ? '<p class="rx-fine">' + esc(hw('hoSub', 'rAsst')) + '</p>' : '') + recheckHTML();
  }
  function cardHTML(d) {
    var code = d.fail || (!d.run && d.stage !== 'done' ? 'paused' : ''), can = !!(navigator.canShare && W.File), rt = route(d.mode), way = !!code && rt !== 'app' && code !== 'few', o = '<article class="rx-card' + (bare(d) ? ' is-bare' : '') + '" data-id="' + d.id + '">' + boxHTML(d) + '<div class="rx-side">';
    if (d.run) o += '<p class="rx-now" role="status" aria-live="polite">' + SPIN + '<span>' + esc(nowLine(d)) + '</span></p>' + learned(d) + (d.mode === 'video' ? '<p class="rx-fine">' + esc(t('gWait')) + '</p>' : '');
    else if (waits(d)) o += '<p class="rx-now rx-from">' + esc(t('gFromAi')) + '</p><p class="rx-qt">' + esc(d.queue.title || d.topic) + '</p><p class="rx-fine rx-qs">' + esc(C.line(d.scenes.map(function (x) { return x.say; }).filter(Boolean).join(' '), 220)) + '</p>' +
      '<div class="rx-two"><button type="button" class="ld-btn ld-btn--primary" data-rx="retry">' + esc(t('gMakeIt') + credLabel(C.genLeft(d, CR, false).total)) + '</button></div><p class="rx-fine">' + esc(t('gQReady')) + '</p>';
    else if (way) o += wayHTML(d, code, rt);   /* 29 Dec 2026: the app's own maker is known to be off: the way that works, not "Try again" */
    else if (code) o += '<p class="rx-now rx-err" role="status">' + esc(C.failLine(code, L, owner(), d.prov)) + '</p>' +
      (code === 'few' ? '' : '<div class="rx-two"><button type="button" class="ld-btn ld-btn--primary" data-rx="retry">' + esc(t(code === 'paused' ? 'gGoOn' : 'retry') + credLabel(C.genLeft(d, CR, false).total)) + '</button>' +
        (code === 'ownKey' ? '<button type="button" class="ld-btn ld-btn--glass" data-rx="key">' + esc(t('mKeyRow')) + '</button>' : '') + '</div>') +   /* the person's own key did not work: one tap to where it is kept */
      '';   /* 29 Dec 2026: what the provider answered is no longer shown to anyone */   /* what the provider answered, for the owner: under the button, so the button stays in view */
    else o += (d.joined === 'no' ? '<p class="rx-fine">' + esc(t('apart')) + '</p>' : d.joined === 'yes' && d.edit === 'no' ? '<p class="rx-fine">' + esc(t('editNo')) + '</p>' : '') +
      '<div class="rx-two"><button type="button" class="ld-btn ld-btn--primary" data-rx="save">' + esc(t('save')) + '</button>' + (can ? '<button type="button" class="ld-btn ld-btn--glass" data-rx="share">' + esc(t('share')) + '</button>' : '') + '</div>';
    return o + '</div><div class="rx-acts" role="group">' + actsHTML(d) + '</div><p class="rx-fine rx-said" id="rxSaid" role="status"></p>' + (d.stage === 'done' ? '<p class="rx-fine rx-tick">' + esc(t('aiTick')) + '</p>' : '') + '</article>';
  }
  /* 30 Dec 2026: "Earlier" is a part of the tray under the composer: compartments three across, the picture with its name under it
     (before: a strip of small upright pictures that the composer lay on). The newest six; "See all" shows the rest in place. */
  function stripHTML(l, jobs) {
    jobs = jobs || []; var SH = W.StudioShelf, n = l.length + jobs.length, tidy = SH && SH.tidy ? SH.tidy : C.line, end = ALL || n <= 6 ? n : 6;
    var all = l.map(function (d) {
      var has = d.scenes[0] && d.scenes[0].pic === 'ok', photo = d.mode === 'photo', bad = !d.run && d.stage !== 'done' && !waits(d); var nm = tidy(waits(d) ? d.queue.title || d.topic : d.prompt || d.topic || d.idea || '');
      return {at: +d.ts || 0, h: '<button type="button" class="rx-it' + (waits(d) ? ' is-new' : '') + '" data-rx="show" data-id="' + d.id + '" aria-label="' + esc(t(waits(d) ? 'gItemQ' : photo ? 'gItemP' : 'gItemV')) + '"><span class="rx-th' + (bad && route(d.mode) !== 'app' ? ' is-calm' : '') + '"' + (has ? ' data-file="pic:' + d.id + ':0"></span>' : '>' + IC[photo ? 'pic' : 'cam'] + '</span>') +
        (d.run ? SPIN : '<i class="rx-kind' + (bad ? ' is-bad' : '') + '" aria-hidden="true">' + (bad ? '!' : IC[photo ? 'pic' : 'play']) + '</i>') + '<b class="rx-nm">' + esc(nm || t(photo ? 'gPhotoM' : 'gVideo')) + '</b></button>'}; }).concat(
      /* 29 Dec 2026: what the person's assistant has, or has sent back */
      jobs.map(function (j) { var ready = jobDone(j), pic = SH && SH.pic ? SH.pic(j.id) : '';
        return {at: Date.parse(j.created_at || '') || Date.now(), h: '<button type="button" class="rx-it rx-itj' + (ready ? ' is-new' : '') + '" data-rx="showJob" data-id="' + esc(j.id) + '" aria-label="' + esc(t(ready ? 'jReady' : 'jItem')) + '"><span class="rx-th"' + (pic ? ' style="background-image:url(&quot;' + esc(pic) + '&quot;)">' : '>' + IC.cam) + '</span><i class="rx-kind" aria-hidden="true">' + (ready ? IC.play : '…') + '</i><b class="rx-nm">' + esc(tidy(j.title || '') || t('jItem')) + '</b></button>'}; }));
    all.sort(function (a, b) { return b.at - a.at; });
    return '<div class="bx-h rx-earlier"><h2>' + esc(t('gEarlier')) + '</h2>' + (end < n ? '<button type="button" class="rx-all" data-rx="allEarly">' + esc(sw2('all', 'gEarlier')) + ' <span>' + n + '</span></button>' : '') + '</div>' +
      '<div class="rx-strip" role="group" aria-label="' + esc(t('gEarlier')) + '">' + all.slice(0, end).map(function (x) { return x.h; }).join('') + '</div>';
  }
  /* a video with the person's assistant: waiting in words (no frame with nothing in it), ready with the video itself */
  function jobHTML(j) {
    var fl = (j.files || []).filter(function (f) { return f && f.url; }), f0 = fl.filter(function (f) { return f.of === 'official'; })[0] || fl.filter(function (f) { return f.kind === 'video'; })[0] || fl[0], ready = jobDone(j) && !!f0, line = HO() && HO().line ? HO().line(j) : '', sure = SURE === 'jdrop:' + j.id;
    var o = '<article class="rx-card rx-job' + (ready ? '' : ' is-bare') + '" data-job="' + esc(j.id) + '">';
    if (ready) o += '<div class="rx-box">' + (f0.kind === 'video' ? '<video class="rx-jvid" playsinline controls preload="metadata" src="' + esc(f0.url) + '" aria-label="' + esc(t('jReady')) + '"></video>' : '<img class="has" alt="' + esc(t('jReady')) + '" src="' + esc(f0.url) + '">') + '</div>';
    o += '<div class="rx-side"><p class="rx-now" role="status">' + esc(line || t(ready ? 'jReady' : j.state === 'working' ? 'jWorking' : 'jSent')) + '</p>' + (j.title ? '<p class="rx-qt">' + esc(j.title) + '</p>' : '') +
      ((j.state === 'preview_ready' || j.state === 'approved' || j.state === 'working') && HO() ? '<div class="rx-two"><button type="button" class="ld-btn ld-btn--primary" data-rx="jobHand">' + esc(HO().word(j.state === 'preview_ready' ? 'pvLook' : 'pgLook')) + '</button></div>' : ready && f0.kind === 'video' && HO() && HO().clean && HO().clean(j) ? '<div class="rx-two"><button type="button" class="ld-btn ld-btn--primary" data-rx="jobText">' + esc(t('txtOn')) + '</button><button type="button" class="ld-btn ld-btn--glass" data-rx="jobSave">' + esc(t('save')) + '</button></div>' : ready ? '<div class="rx-two"><button type="button" class="ld-btn ld-btn--primary" data-rx="jobSave">' + esc(t('save')) + '</button></div>' : j.state === 'working' ? '' : HO() ? '<div class="rx-two"><button type="button" class="ld-btn ld-btn--primary" data-rx="jobHand">' + esc(hw('hoT', 'rSendA')) + '</button></div>' : '<p class="rx-fine">' + esc(t('jWait')) + '</p>') + '</div>';
    return o + '<div class="rx-acts" role="group">' + chip('jobDrop', sure ? t('delQ') : t('del'), {cls: 'rx-del' + (sure ? ' is-sure' : '')}) + '</div><p class="rx-fine rx-said" id="rxSaid" role="status"></p></article>';
  }
  function stageHTML() { var j = CURJ ? jobBy(CURJ) : null, d = j ? null : shown(); return j ? jobHTML(j) : d ? cardHTML(d) : ''; }
  /* under the composer: the earlier ones */
  function earlyHTML() {
    var j = CURJ ? jobBy(CURJ) : null, d = j ? null : shown(), rest = drafts().filter(function (x) { return x !== d; }), restJ = JOBS.filter(function (x) { return x !== j; });
    return rest.length || restJ.length ? stripHTML(rest, restJ) : '';
  }
  function calm() { try { return W.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } }
  function tryPlay(v) { var p = v.play(); if (p && p.catch) p.catch(function () { }); }
  /* the finished video plays by itself without sound (a tap turns the sound on); where joining was not possible, the clips one after the other */
  function wireVideo(st) {
    var v = st.querySelector('video.rx-video'), d = shown(); if (!v || !d) return;
    v.muted = true; if (calm()) v.controls = true;
    v.addEventListener('loadeddata', function once() { v.removeEventListener('loadeddata', once); if (!calm()) tryPlay(v); });
    if (d.joined === 'yes') return fill(v, finalKey(d));
    var at = 0, load = function (play) { url('clip:' + d.id + ':' + at).then(function (u) { if (!u || !v.isConnected) return; v.src = u; if (play) tryPlay(v); }); };
    v.loop = false; v.addEventListener('ended', function () { at = (at + 1) % d.scenes.length; load(true); }); load(false);
  }
  /* the stage is drawn again only when what it shows changed, so a playing video is not started over by a number that arrived */
  function paintEarly() { var b = body('gen'), e = b && b.querySelector('#rxEarly'), h; if (!e) return; h = earlyHTML(); if (e.__h !== h) { e.innerHTML = h; e.__h = h; fillAll(e); } }
  function paintStage() {
    var b = body('gen'), st = b && b.querySelector('#rxStage'); if (!st) return; paintEarly(); var html = stageHTML(); if (html === LAST) return; LAST = html;
    SOUND = ''; st.innerHTML = html = stageHTML(); LAST = html; fillAll(st); wireVideo(st);
  }
  function paintMake(d) { if (!d || shown() === d || d.run) paintStage(); paintBar(); }
  /* while the cut is being made only its own line moves */
  function paintNow(d) {
    var b = body('gen'), card = b && b.querySelector('.rx-card[data-id="' + d.id + '"]'), now = card && card.querySelector('.rx-now span:not(.rx-spin)'), acts = card && card.querySelector('.rx-acts');
    if (!card) return; if (now && d.run) now.textContent = nowLine(d); if (acts) acts.innerHTML = actsHTML(d);
    LAST = stageHTML();
  }
  function tell(m) { var el = D.getElementById('rxSaid'); if (el) el.textContent = m || ''; }
  function paint() { paintStage(); paintComp(); }
  function toTop() { var el = P.get('rx'); if (el) el.scrollTop = 0; }

  /* the door: ONE page. Nothing is asked and nothing starts; what was being made when the page went away goes on (resumeAll). */
  function open(o) {
    if (o && (o.format === 'text' || o.format === 'talk')) { comp().format = o.format; if (o.format === 'text') comp().cont = ''; saveComp(); }
    if (W.StudioMe && W.StudioMe.known) W.StudioMe.known().then(paintComp, function () { });   /* the saved place has a name */
    LAST = ''; MSG = ''; NEED = ''; SURE = ''; CUR = ''; CURJ = ''; ALL = false;
    page('gen', null, '<div class="rx-stage" id="rxStage"></div><div class="rx-comp" id="rxComp">' + compHTML() + '</div><div class="rx-early" id="rxEarly"></div>', {after: fillAll});
    paintStage(); grow(); sweep();
    loadCR().then(resumeAll, resumeAll);
    pullQueue(); hearFaces();
    loadLinks(); loadJobs();   /* 29 Dec 2026: is an assistant connected, and what it has or has sent back: nothing is made, nothing opens */
    loadML();   /* which models are on for this person: nothing is made and nothing is taken */
  }
  /* the kept photos can arrive a moment after the start (studio/ai-media.js): the slot and the page then show them */
  var FACED = false; function hearFaces() { if (FACED || !AM().onFaces) return; FACED = true; AM().onFaces(function () { paintComp(); paintYou(); lookAtFaces(); }); }
  /* from a saved video in the Swipe file ("Remake this video"): this screen with that video in the "Like this" slot */
  function from(id) { var c = comp(); c.like = String(id).slice(0, 80); c.cont = ''; c.mode = 'video'; saveComp(); open(); }

  /* ---------------- one tap: everything, in order ---------------- */
  var RUN = {}, GOING = {}, WAIT = {};   /* RUN: requests on their way ('rx…:0:vid'); GOING: entries whose steps are running; WAIT: the clip step waiting for its videos */
  var STEP = {watch: watch, write: write, pics: pics, clips: clips, join: join};
  function made(d) { return d.scenes.some(function (x) { return x.pic === 'ok' || x.vid === 'ok' || x.vid === 'busy'; }); }
  /* go on from where the entry stands until it is done or a step says no. Each step writes what it made into the entry before the
     next one starts; a step that changed nothing ends the run instead of being asked again. */
  function go(d) {
    if (GOING[d.id]) return; GOING[d.id] = 1; d.run = true; d.fail = ''; delete d.why; save(d); CUR = d.id; CURJ = ''; paint();
    var step = function () {
      var st = d.stage = C.stageOf(d); save(d); paintMake(d);
      if (st === 'done' || byId(d.id) !== d) return Promise.resolve();
      return STEP[st](d).then(function () { if (byId(d.id) === d && C.stageOf(d) === st) throw new Error('ai'); return step(); });
    };
    step().then(function () { delete GOING[d.id]; d.run = false; d.stage = C.stageOf(d); save(d); if (d.stage === 'done' && !d.own) offClear(); paint(); loadCR(); }, function (e) { delete GOING[d.id]; stop(d, e); });
  }
  /* a step said no: the run stops there, with the reason in one line and "Try again" that goes on from that step. What the owner can
     switch on (the key, its billing) is said to the owner in Google's own words. The membership sheet and the credits page stay what
     they are; for someone who is not a member nothing was made, so nothing stays behind and the text is back in the box. */
  function stop(d, e) {
    var m = String(e && e.message || ''), gate = m === 'members_only' || m === 'sign_in', c = comp();
    if (byId(d.id) !== d) return;
    d.run = false; d.stage = C.stageOf(d);
    d.fail = gate ? 'paused' : noAnswer(e) && d.stage === 'pics' && W.navigator.onLine !== false && !owner() ? 'picLost' : C.failOf(m, d.stage);
    if (owner() && e && e.detail) d.why = String(e.detail);
    if (C.isOff(d.fail) && !d.own) offSet(d.fail === 'offv' ? 'video' : 'all');   /* 29 Dec 2026: from here the room offers the way that works */
    var mo = C.modelOf(d.model); if (mo && mo.provider === 'fal' && !d.own) d.prov = 'fal'; else delete d.prov;   /* whose switch the owner reads about */
    var last = d.scenes[d.scenes.length - 1], line = C.failLine(d.fail, L, owner(), d.prov);
    if (gate && !made(d) && !d.queue) { if (!c.text) setText(d.prompt); dropDraft(d); CUR = ''; }
    /* the next 8 seconds of a finished video did not come: the video stays as it was, the words are back in the box with the reason
       under them, and send is its "Try again" */
    else if (last && last.cont && last.vid !== 'ok' && last.vid !== 'busy' && d.scenes.length > 1 && d.scenes.slice(0, -1).every(function (x) { return x.vid === 'ok'; })) {
      d.scenes.pop(); del('pic:' + d.id + ':' + d.scenes.length); d.fail = ''; delete d.why; d.joined = '';
      c.cont = d.id; if (!c.text) c.text = last.act ? last.act + ' "' + last.say + '"' : last.say; saveComp(); MSG = gate ? '' : line; NEED = '';
      var f = D.getElementById('rxText'); if (f) f.value = c.text; grow(); go(d);
    } else save(d);
    paint(); loadCR();
    if (m === 'credits') needCredits();   /* the card says what happened; this is the page where credits are bought */
    else if (gate && AM().why) AM().why(e);
  }
  /* 1  the "Like this" video: watched where its link can be looked at (its words, its seconds and cuts, how its first picture is set
        up, what the body does), else read from its saved words. Then what makes it work. No credits. */
  function watch(d) {
    var card = d.src.id ? sw().filter(function (x) { return x && String(x.id) === d.src.id; })[0] : null, w = C.enough(d.words) ? d.words : C.wordsOf(card), seen = null;
    var looked = d.src.link ? S.ai({action: 'words', link: d.src.link, watch: true}).then(function (j) {
      var w1 = C.wordsOf(j); if (!C.enough(w1)) { if (C.enough(w)) return w; throw new Error('too_few_words'); } seen = C.seenOf(j.seen); return w1;
    }, function (e) { if (C.enough(w)) return w; throw e; }) : C.enough(w) ? Promise.resolve(w) : Promise.reject(new Error('too_few_words'));
    return looked.then(function (w2) {
      if (!C.enough(w2)) throw new Error('too_few_words');
      return call({action: 'remix_read', words: w2, lang: outLang(), seen: seen || undefined}).then(function (j) {
        var read = C.cleanRead(j.read, w2, seen || undefined); if (!read) throw new Error('ai');
        d.words = w2; d.read = read; save(d);
      });
    });
  }
  /* 2  the words, where the person typed none: on the shape of the "Like this" video, or from the sentence. Never more scenes than
        the length that was paid for. No credits. */
  function script(d, n) {
    var th = subj(d), src = C.allWords(d.words), said = d.sayMode === 'same' ? C.text(d.words && (d.words.transcript || d.words.onscreen), LIM.transcript) : '';
    /* 29 Dec 2026: "The same words, in my language": what is said in the video, translated (mode 'same'); the copy check is not for
       this one (it is the person's own choice), the health check is. Everything else: new words on the video's shape, as before. */
    var same = C.words(said) >= LIM.minWords;
    return call({action: 'remix_script', read: d.read, thing: th, me: C.styleOf(acc(), L), lang: outLang(), n: C.sceneCount(n), idea: d.idea || undefined, src: same ? undefined : src, mode: same ? 'same' : undefined, said: same ? said : undefined}).then(function (j) {
      var got = C.cleanScenes(j, same ? {own: th.name, min: LIM.clipsMin, none: true} : {src: src, own: th.name + ' ' + (d.idea || ''), min: LIM.clipsMin, none: true}); if (!got) throw new Error('ai');
      got.scenes = got.scenes.slice(0, C.sceneCount(n)); return got;
    });
  }
  function write(d) {
    return script(d, d.n).then(function (got) {
      /* the look that would fit is kept as a hint for "Change the words"; the place stays the video's or the sentence's own */
      d.scenes = got.scenes.map(C.sceneNew); d.hooks = []; d.lookAi = got.look; d.lookWhy = got.lookWhy; save(d);
    });
  }
  /* 3  the first picture of each clip. Only the person's own photos are sent; of the "Like this" video only words, and only for the
        first picture: how its first picture is set up, so the person sits in the same kind of place (a car stays a car) unless they
        chose a look themselves. The clips after the first get this video's own first picture instead, so the clothes, the place and
        the light stay. 1 credit each. */
  function makePic(d, i) {
    var x = d.scenes[i], f = faces().slice(0, LIM.faces), frame = i === 0 && liked(d) ? d.read.frame || '' : '';
    if (!f.length) return Promise.reject(new Error('pic'));
    x.pask = Date.now(); delete x.cont; x.vid = 'none'; x.op = ''; d.joined = ''; save(d); paintMake(d);
    /* 29 Dec 2026: the look the person asked for: its line with every picture, the clothes photo with the first (the later ones keep
       the first picture's clothes). Sent only where there is one, so nothing changes for everyone else. */
    return (i > 0 ? url('pic:' + d.id + ':0').then(function (u) { return u ? AM().b64(u, 1024) : ''; }) : d.wearPic ? url('wear:' + d.id).then(function (u) { return u ? AM().b64(u, 900) : ''; }, function () { return ''; }) : Promise.resolve('')).then(function (extra) {
      var first = i > 0 ? extra : '', clothes = i > 0 ? '' : extra;
      return call({action: 'image', kind: 'scene', model: d.model || undefined, own: ownOf(d), refs: f.concat(first ? [first] : clothes ? [clothes] : []), nMe: f.length, look: d.look, act: x.act || d.idea || '', thing: '', show: false, frame: frame, same: frame && d.look === 'own' ? true : undefined, prev: first ? true : undefined,
        wear: d.wear || undefined, wearPic: clothes ? true : undefined}); })
      .then(function (j) { return put('pic:' + d.id + ':' + i, toBlob(j.image, j.mime || 'image/png')); })
      .then(function () { x.pic = 'ok'; delete x.pask; save(d); paintMake(d); },
        /* a "no" from the server took nothing; a request nobody answered may have made its picture, so it stays marked as asked */
        function (e) { x.pic = 'fail'; if (!noAnswer(e) || W.navigator.onLine === false) delete x.pask; save(d); throw e; });
  }
  function pics(d) {
    var todo = [], at = 0, bad = null; d.scenes.forEach(function (x, i) { if (x.pic !== 'ok') todo.push(i); });
    function next() { if (at >= todo.length || bad) return Promise.resolve(); var i = todo[at++]; return makePic(d, i).then(next, function (e) { bad = bad || e; }); }
    /* the first picture first (the others are made to match it), then two at a time */
    return (todo[0] === 0 ? makePic(d, todo[at++]) : Promise.resolve()).then(function () { return Promise.all([next(), next()]); }).then(function () { loadCR(); if (bad) throw bad; });
  }
  /* the picture a video ends on: where its next 8 seconds begin */
  function lastFrame(blob) {
    return new Promise(function (ok, no) { var v = D.createElement('video'), u = URL.createObjectURL(blob), end = function (f, a) { URL.revokeObjectURL(u); f(a); };
      v.muted = true; v.playsInline = true; v.preload = 'auto';
      v.onloadedmetadata = function () { v.currentTime = Math.max(0, (v.duration || 0) - 0.08); };
      v.onseeked = function () { try { var c = D.createElement('canvas'); c.width = v.videoWidth; c.height = v.videoHeight; c.getContext('2d').drawImage(v, 0, 0); c.toBlob(function (b) { if (b) end(ok, b); else end(no, new Error('frame')); }, 'image/jpeg', 0.92); } catch (e) { end(no, e); } };
      v.onerror = function () { end(no, new Error('frame')); }; v.src = u; });
  }
  /* 4  one clip from its first picture: the words exactly as they stand, how the "Like this" video talks (pace, tone, how lively) and
        what its body does in this part of it, in words. The job's name is kept so a reload fetches the video instead of paying again.
        20 credits each. */
  function makeClip(d, i) {
    var k = d.id + ':' + i + ':vid', x = d.scenes[i]; if (RUN[k] || !x || x.pic !== 'ok') return Promise.resolve();
    /* 27 Dec 2026 (lead's review): the request carries a name of its own (rid) that is saved BEFORE it is sent, so a reload in the
       moment between asking and the answer finds the paid job again (video_find) instead of losing it */
    RUN[k] = 1; x.vid = 'busy'; x.op = ''; x.err = ''; if (ownOf(d)) x.own = true; else delete x.own;   /* 27 Dec 2026 (night): made on the person's own key, so it is fetched with it */
    x.rid = rid(); x.ask = Date.now(); d.joined = ''; save(d); paintMake(d);
    var mv = liked(d) ? C.movesFor(d.read, i, d.scenes.length) : [], act = x.act || d.idea || '', quiet = !C.words(x.say);
    return url('pic:' + d.id + ':' + i).then(function (u) { return AM().b64(u, 1024); })
      .then(function (img) { return call({action: 'video', kind: 'scene', rid: x.rid, model: d.model || undefined, own: ownOf(d), image: img, say: x.say, act: act, pace: d.read.voice.pace, tone: d.read.voice.tone, lang: outLang(),
        energy: d.read.energy || undefined, moves: mv.length ? mv : undefined, silent: quiet ? true : undefined}); })
      .then(function (j) { x.op = String(j.op || ''); if (!x.op) throw new Error('ai'); x.rid = ''; save(d); delete RUN[k]; poll(d, i); },
        function (e) { delete RUN[k];
          /* nobody answered (the page is going away, or the line dropped after the request left): the job may have started and been
             paid for, so it is looked for by its request's name instead of being called failed. Offline, it never left. */
          if (noAnswer(e) && x.rid && W.navigator.onLine !== false) { makeClip.said = 1; save(d); paintMake(d); find(d, i, 0); return; }
          x.vid = 'fail'; x.err = 'start'; x.rid = ''; save(d); paintMake(d); throw e; });
  }
  function poll(d, i) {
    var k = d.id + ':' + i + ':vid', x = d.scenes[i], n = 0; if (RUN[k] || !x || x.vid !== 'busy' || !x.op) return;
    RUN[k] = 1;
    (function ask() {
      if (byId(d.id) !== d || d.scenes[i] !== x || x.vid !== 'busy') { delete RUN[k]; return; }
      n++; call({action: 'video_status', op: x.op, own: x.own === true}).then(function (s) {
        if (!s.done) { if (n < 150) return setTimeout(ask, POLL); delete RUN[k]; return; }
        if (s.failed || !s.video) { x.vid = 'fail'; x.op = ''; x.err = ''; delete RUN[k]; save(d); settle(d); loadCR(); return; }
        return put('clip:' + d.id + ':' + i, toBlob(s.video, 'video/mp4')).then(function () { x.vid = 'ok'; x.op = ''; delete RUN[k]; save(d); settle(d); });
      }, function (e) {
        if (String(e && e.message) === 'not_found') { x.vid = 'fail'; x.op = ''; x.err = 'start'; delete RUN[k]; save(d); settle(d); return; }
        if (/^own_(key|money)$/.test(String(e && e.message))) { delete RUN[k]; return keyStop(d, i, e); }
        if (n < 150) setTimeout(ask, POLL * 1.5); else delete RUN[k];
      });
    })();
  }
  /* 27 Dec 2026 (night): a clip that is being made on the person's own key can only be fetched with that key. The key is refused,
     or their account there is empty: the clip stays what it is (it is on their account, and the right key fetches it), the run
     stops and says so. The key is not on this phone any more: nothing here can fetch that clip, so it counts as not made. */
  function keyStop(d, i, e) {
    var x = d.scenes[i], a = AM(), w = WAIT[d.id];
    if (x && !(a.own && a.own.has(/^fal\//.test(x.op) ? 'fal' : 'google'))) { x.vid = 'fail'; x.op = ''; x.err = 'start'; delete x.own; }
    if (byId(d.id) === d) save(d);
    if (w) { delete WAIT[d.id]; return w.no(e); }
    if (byId(d.id) === d && !d.run) { d.fail = C.failOf(String(e.message), 'clips'); save(d); paint(); }
  }
  var POLL = 6000;
  function noAnswer(e) { var n = String(e && e.name || ''); return n === 'TypeError' || n === 'AbortError'; }   /* fetch itself failed; a server's "no" is an Error with its reason */
  function rid() { var a = 'abcdefghijklmnopqrstuvwxyz0123456789', o = '', b = new Uint8Array(20); (W.crypto || W.msCrypto).getRandomValues(b); for (var i = 0; i < b.length; i++) o += a[b[i] % 36]; return o; }
  function find(d, i, n) {
    var k = d.id + ':' + i + ':vid', x = d.scenes[i]; if (RUN[k] || !x || x.vid !== 'busy' || x.op || !x.rid) return;
    RUN[k] = 1;
    var lost = function () { delete RUN[k]; x.vid = 'none'; x.rid = ''; save(d); settle(d); loadCR(); };
    call({action: 'video_find', rid: x.rid}).then(function (j) {
      delete RUN[k]; if (byId(d.id) !== d || d.scenes[i] !== x || x.vid !== 'busy') return;
      if (j && j.op) { x.op = String(j.op); x.rid = ''; save(d); poll(d, i); return; }
      /* not there yet: the server writes the job down a few seconds after it was asked; after a minute it never started (nothing was paid, or it was given back) */
      if (n < 8 && Date.now() - (x.ask || 0) < 90000) setTimeout(function () { find(d, i, n + 1); }, FIND); else lost();
    }, function () { delete RUN[k]; if (n < 8) setTimeout(function () { find(d, i, n + 1); }, FIND * 2); else lost(); });
  }
  var FIND = 5000;
  /* the videos that were being made when the page went away are fetched again: by the job's name, or by the name of its request */
  function resume(d) { d.scenes.forEach(function (x, i) { if (x.vid !== 'busy') return; if (x.op) poll(d, i); else if (x.rid) find(d, i, 0); else { x.vid = 'none'; save(d); } }); }
  /* every clip that is not there is started, one after the other; when one cannot start (no credits, a word the app does not allow,
     the AI switched off) the rest are not asked for. The step ends when no video is being made any more. */
  function clips(d) {
    return new Promise(function (ok, no) {
      var todo = []; WAIT[d.id] = {ok: ok, no: no, err: null}; resume(d);
      d.scenes.forEach(function (x, i) { if (x.vid === 'none' || x.vid === 'fail') todo.push(i); });
      todo.reduce(function (p, i) { return p.then(function () { return makeClip(d, i); }); }, Promise.resolve()).then(function () { settle(d); }, function (e) { if (WAIT[d.id]) WAIT[d.id].err = e; settle(d); });
    });
  }
  function settle(d) {
    var w = WAIT[d.id]; paintMake(d);
    if (!w || d.scenes.some(function (x) { return x.vid === 'busy'; })) return;
    delete WAIT[d.id]; loadCR();
    var bad = d.scenes.filter(function (x) { return x.vid === 'fail'; })[0];
    if (w.err) return w.no(w.err);
    if (bad) return w.no(new Error(bad.err === 'start' ? 'vid0' : 'vid'));
    if (d.scenes.every(function (x) { return x.vid === 'ok'; })) return w.ok();
    w.no(new Error('vid0'));   /* a request that was looked for and never became a job: nothing was charged */
  }

  /* 5  the clips become one video, its pauses are cut and its words set as captions */
  var CAPY = 0.62, CAPS = 23;   /* where the captions sit (the lower middle, above the apps' own lines) and how big, in the Studio's text look */
  function cutKey(d, cap) { return 'cut:' + d.id + ':' + (cap ? 1 : 0); }
  function canEdit() { var sp = W.StudioSpoken, ed = W.StudioSpokenEdit; return !!(sp && sp._bake && sp._islands && sp._text && ed && ed.pauses && (W.AudioContext || W.webkitAudioContext)); }
  function soundOf(blob) {
    return blob.arrayBuffer().then(function (ab) { return new Promise(function (ok) { var AC = W.AudioContext || W.webkitAudioContext, ac = new AC(), end = function (b) { try { ac.close(); } catch (e) { } ok(b || null); };
      var p = ac.decodeAudioData(ab, function (b) { end(b); }, function () { end(null); }); if (p && p.catch) p.catch(function () { }); }); }).catch(function () { return null; });
  }
  /* the joined video with its pauses cut (studio/spoken-edit.js: the same rule as Talking's auto-edit) and, when `cap`, the words of
     each scene as captions in the Studio's own text look (studio/spoken.js), shown while they are spoken. The sound is not changed. */
  function makeCut(d, cap, onP) {
    if (!canEdit()) return Promise.reject(new Error('edit'));
    var SP = W.StudioSpoken;
    return Promise.all([get('final:' + d.id)].concat(d.scenes.map(function (x, i) { return get('clip:' + d.id + ':' + i).then(function (b) { if (!b) throw new Error('gone'); return b.arrayBuffer(); }); }))).then(function (l) {
      var blob = l[0], at = 0; if (!blob) throw new Error('gone');
      var sc = d.scenes.map(function (x, i) { var len = W.Mp4Join.info(l[i + 1]).picture.seconds, o = {say: x.say, a: at, b: at + len}; at += len; return o; });
      return soundOf(blob).then(function (buf) {
        var pieces = buf ? SP._islands(buf).list : [], cuts = W.StudioSpokenEdit.pauses(pieces, at, []).map(function (p) { return p.cut; }), keep = C.keepOf(cuts, at), plan = cap ? C.capPlan(sc, pieces) : [];
        var u = URL.createObjectURL(blob), look = {x: 0.5, y: CAPY, s: CAPS}, done = function () { URL.revokeObjectURL(u); };
        return SP._bake({blob: blob, url: u, ms: Math.round(at * 1000), mir: false, fit: false, text: '', bits: 8e6,
          pos: {x: 0.5, y: CAPY, s: CAPS, draw: function (x, s0, w, h, sec) { var c = C.capAt(plan, +sec || 0); if (c) SP._text(x, c, w, h, look); }}}, keep, onP, false)
          .then(function (out) { done(); if (!out || !out.size) throw new Error('edit'); return put(cutKey(d, cap), out); }, function (e) { done(); throw e; });
      });
    });
  }
  function editing(d, cap, paint1) {
    EDIT = {id: d.id, p: 0}; paint1();
    return makeCut(d, cap, function (p) { if (EDIT && EDIT.id === d.id && p !== EDIT.p) { EDIT.p = p; paint1(); } }).then(function () { EDIT = null; return true; }, function () { EDIT = null; return false; });
  }
  /* the scenes' videos joined into one file with its sound (studio/mp4-join-core.js), then cut. Where joining is not possible they stay apart. */
  function join(d) {
    if (JOIN || EDIT) return new Promise(function (r) { setTimeout(r, 1000); }).then(function () { return join(d); });   /* another cut is being made: wait for it */
    JOIN = d.id;
    return Promise.all(d.scenes.map(function (x, i) { return get('clip:' + d.id + ':' + i).then(function (b) { if (!b) throw new Error('gone'); return b.arrayBuffer(); }); })).then(function (bufs) {
      var out = null; try { out = W.Mp4Join.join(bufs); } catch (e) { out = null; }
      d.edit = ''; del('cut:' + d.id + ':');
      if (!out) { d.joined = 'no'; return; }
      return put('final:' + d.id, new Blob([out], {type: 'video/mp4'})).then(function () { d.joined = 'yes'; JOIN = '';
        return editing(d, d.cap !== false, function () { paintNow(d); }).then(function (ok) { d.edit = ok ? 'yes' : 'no'; }); });
    }).then(function () { JOIN = ''; save(d); }, function (e) { JOIN = ''; return verify(d).then(function () { throw e; }); });
  }
  /* which file is the finished video: the cut (with or without captions) when there is one, else the scenes as they were joined */
  function finalKey(d) { return d.edit === 'yes' ? cutKey(d, d.cap !== false) : 'final:' + d.id; }
  /* the captions switch: the other version is made once, then both are there */
  function setCap(d) {
    if (EDIT || d.edit !== 'yes') return; var want = d.cap === false;
    var show = function () { d.cap = want; save(d); LAST = ''; paintStage(); };
    get(cutKey(d, want)).then(function (b) { if (b) return show();
      editing(d, want, function () { paintNow(d); }).then(function (ok) { if (ok) return show(); paintNow(d); tell(t('fail')); }); });
  }
  function files(d) {
    var name = d.topic || '';
    if (d.mode === 'photo') return get('pic:' + d.id + ':0').then(function (b) { var jpg = b && /jpe?g/.test(b.type); return b ? [new File([b], C.fileName(name).replace(/\.mp4$/, jpg ? '.jpg' : '.png').replace('-video', '-photo'), {type: b.type || 'image/png'})] : []; });
    if (d.joined === 'yes') return get(finalKey(d)).then(function (b) { return b || get('final:' + d.id); }).then(function (b) {
      var webm = b && /webm/.test(b.type); return b ? [new File([b], webm ? C.fileName(name).replace(/\.mp4$/, '.webm') : C.fileName(name), {type: webm ? 'video/webm' : 'video/mp4'})] : []; });
    return Promise.all(d.scenes.map(function (x, i) { return get('clip:' + d.id + ':' + i).then(function (b) { return b ? new File([b], C.fileName(name, i), {type: 'video/mp4'}) : null; }); })).then(function (l) { return l.filter(Boolean); });
  }
  function saveVideo(d) {
    files(d).then(function (l) { if (!l.length) return tell(t('gone'));
      l.forEach(function (f, i) { setTimeout(function () { var a = D.createElement('a'), u = URL.createObjectURL(f); a.href = u; a.download = f.name; D.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(u); }, 60000); }, i * 400); }); });
  }
  function shareVideo(d) {
    files(d).then(function (l) { if (!l.length) return tell(t('gone'));
      if (navigator.canShare && navigator.canShare({files: l})) return navigator.share({files: l}).catch(function () { });
      saveVideo(d); });
  }

  /* ---------------- what the buttons on the one screen do ---------------- */
  var FRESH = 30 * 60000;   /* a run that stood still longer than this does not spend by itself when the screen is opened again */
  function gate() { if (W.StudioMember && W.StudioMember.ok && W.StudioMember.ok() === false) { W.StudioMember.sheet('ai'); return false; } return true; }
  function srcOf(card) { return card ? {id: card.id, link: C.linkOf(card.link), creator: card.creator || card.handle, views: card.views} : null; }
  function start(d) { setRoad(d); drafts().unshift(d); SURE = ''; toTop(); go(d); }
  /* send: ONE tap. What cannot be made is said under the text box before anything is spent; what the credits do not reach opens the
     page where they are bought; everything else starts, and the box is free for the next one. */
  function send() {
    var c = comp(), f = D.getElementById('rxText'); if (f) c.text = C.text(f.value, LIM.prompt); saveComp();
    /* 29 Dec 2026: the app's own maker is off: the tap goes to the person's assistant, or says the two ways that work */
    var rt = route(); if (rt === 'none') return say(t('rNone')); if (rt === 'assistant') return sendAsst();
    if (running()) return say(t('gOne'));
    if (noStore) return say(t('noStore'));
    if (!gate()) return;
    var cont = contOf(), card = likeCard(), plan = planNow();
    if (plan.err) { say(errText(plan.err), plan.err === 'face' ? 'you' : ''); if (plan.err !== 'face' && f) f.focus(); return; }
    if (lack(C.genCost(plan, CR, false).total, 'box')) return;
    if (cont) return contGo(cont, plan);
    var d = C.genNew({plan: plan, text: c.text, src: srcOf(card), words: card ? C.wordsOf(card) : null, topic: C.styleOf(acc(), L).niche,
      sayMode: card && sayNow() === 'same' ? 'same' : undefined, wear: C.wearOf(c.wear) || undefined, wearPic: c.wearPic || undefined});
    if (!d) return say(t(card ? 'tooFew' : 'needIdea'));
    c.text = ''; saveComp(); MSG = ''; NEED = ''; if (f) { f.value = ''; f.blur(); } grow();
    if (d.wearPic) copy('wear:comp', 'wear:' + d.id).then(function () { start(d); }, function () { start(d); }); else start(d);
  }
  /* "Continue +8 s": the last picture of the finished video is where its next clip begins; that clip is all the tap makes */
  function contGo(d, plan) {
    var i = d.scenes.length, c = comp(), f = D.getElementById('rxText');
    if (i >= LIM.scenesMax) return say(t('gContMax'));
    get('clip:' + d.id + ':' + (i - 1)).then(function (b) { if (!b) throw new Error('gone'); return lastFrame(b); }).then(function (pic) { return put('pic:' + d.id + ':' + i, pic); }).then(function () {
      var x = C.sceneNew({beat: 'show', act: plan.idea, say: plan.say[0]}); x.pic = 'ok'; x.cont = true; d.scenes.push(x); delete d.next;
      c.text = ''; c.cont = ''; saveComp(); MSG = ''; NEED = ''; if (f) { f.value = ''; f.blur(); } grow(); SURE = ''; toTop(); setRoad(d); go(d);
    }, function () { say(t('contFail')); });
  }
  /* "Again": the same request once more, as a new entry beside the first. The "Like this" video is not watched a second time. */
  function again(d) {
    var plan = againPlan(d);
    if (running()) return tell(t('gOne'));
    if (!gate()) return;
    if (plan.err) return tell(errText(plan.err));
    if (lack(C.genCost(plan, CR, false).total)) return;
    var n = C.genNew({plan: plan, text: d.prompt, src: d.src, words: d.words, topic: d.topic, read: liked(d) ? d.read : null, look: d.look, sayMode: d.sayMode, wear: d.wear, wearPic: d.wearPic});
    if (n && n.wearPic) copy('wear:' + d.id, 'wear:' + n.id).then(function () { start(n); }, function () { start(n); }); else if (n) start(n);
  }
  /* "Make it move": exactly this photo becomes a video of 8 seconds. Words in quotes in its text are spoken; without any it only moves. */
  function move(d, say0) {
    var p = C.genParse(d.prompt, false), sy = say0 == null ? p.say : say0, bad = sy ? C.sayProblem(sy) : '';
    if (running()) return tell(t('gOne'));
    if (!gate()) return;
    if (bad) return tell(problemText(bad));
    if (lack(C.price(CR).video)) return;
    var n = C.genMove(d, sy); if (!n) return;
    copy('pic:' + d.id + ':0', 'pic:' + n.id + ':0').then(function () { start(n); });
  }
  /* "Try again" / "Go on": from the step where it stopped, for what is still missing */
  function retry(d) {
    var r = running(); if (r && r !== d) return tell(t('gOne'));
    if (!gate()) return;
    if (!faces().length && d.scenes.some(function (x) { return x.pic !== 'ok'; })) { tell(t('needFace')); return pageYou(); }
    if (lack(C.genLeft(d, CR, false).total)) return;
    took(d); setRoad(d);
    d.scenes.forEach(function (x) { delete x.pask; });
    verify(d).then(function () { go(d); });
  }
  /* the screen was opened: what a tap asked for and the page's going away interrupted goes on. Steps that cost nothing and videos that
     are being made go on in any case; what would spend goes on only while the run is fresh, and never for a picture whose answer
     was cut off (it may be paid already: that is said, with its price on "Try again"). */
  function resumeAll() {
    drafts().forEach(function (d) {
      if (GOING[d.id] || !d.run) return;
      verify(d).then(function () {
        if (GOING[d.id] || byId(d.id) !== d || !d.run) return;
        var cut = d.stage === 'pics' && !owner() && d.scenes.some(function (x) { return x.pask; });
        var paid = d.stage === 'pics' || (d.stage === 'clips' && d.scenes.some(function (x) { return x.vid !== 'ok' && x.vid !== 'busy'; }));
        if (!cut && !(paid && Date.now() - d.up > FRESH)) return go(d);
        d.run = false; d.fail = cut ? 'picLost' : 'paused'; save(d); resume(d); paint();
      });
    });
  }
  function drop(d) {
    if (!twice('drop:' + d.id, function () { paintActs(d); })) return;
    var c = comp(); if (c.cont === d.id) { c.cont = ''; saveComp(); }
    P.close('rx-script'); P.close('rx-film'); delete WAIT[d.id]; delete GOING[d.id]; dropDraft(d); CUR = ''; SURE = ''; paint();
  }
  /* the finished video plays without sound until a tap on it (or on "Sound on") */
  function sound(d, el) {
    var card = el.closest('.rx-card'), v = card && card.querySelector('video'); if (!v || (v.controls && el === v)) return;
    v.muted = !v.muted; SOUND = v.muted ? '' : d.id; if (v.paused) tryPlay(v); paintActs(d);
  }
  function paintActs(d) { var b = body('gen'), card = b && b.querySelector('.rx-card[data-id="' + d.id + '"]'), acts = card && card.querySelector('.rx-acts'); if (acts) { acts.innerHTML = actsHTML(d); LAST = stageHTML(); } }

  /* ---------------- You: the person's own photos ---------------- */
  var HINT = {};   /* what a look at each of the person's photos found ('', 'small', 'studio'), by photo */
  function hintKey(b64) { return b64.length + ':' + b64.slice(0, 48); }
  /* the photo's size and how even its rim is (a plain backdrop all around is a studio portrait); the photo stays on the phone */
  function photoStats(b64) {
    return new Promise(function (ok) { var im = new Image(); im.onload = function () { try {
      var n = 48, cv = D.createElement('canvas'); cv.width = n; cv.height = n; var x = cv.getContext('2d'); x.drawImage(im, 0, 0, n, n); var px = x.getImageData(0, 0, n, n).data, l = [], i, j;
      for (j = 0; j < n; j++) for (i = 0; i < n; i++) if (j < 5 || ((i < 5 || i >= n - 5) && j < n * 0.6)) { var o = (j * n + i) * 4; l.push(0.3 * px[o] + 0.59 * px[o + 1] + 0.11 * px[o + 2]); }
      var m = l.reduce(function (a, v) { return a + v; }, 0) / l.length, sd = Math.sqrt(l.reduce(function (a, v) { return a + (v - m) * (v - m); }, 0) / l.length);
      ok({w: im.naturalWidth, h: im.naturalHeight, edge: sd}); } catch (e) { ok({w: im.naturalWidth, h: im.naturalHeight, edge: -1}); } };
      im.onerror = function () { ok(null); }; im.src = 'data:image/jpeg;base64,' + b64; });
  }
  function lookAtFaces() {
    faces().slice(0, LIM.faces).forEach(function (b64) { var k = hintKey(b64); if (HINT[k] != null) return; HINT[k] = '';
      photoStats(b64).then(function (st) { var h = st ? C.photoHint(st) : ''; if (h) { HINT[k] = h; paintYou(); } }); });
  }
  function faceHint() { var h = ''; faces().slice(0, LIM.faces).forEach(function (b64) { h = h || HINT[hintKey(b64)] || ''; }); return h; }
  function youHTML() {
    var f = faces(), hint = faceHint(), own = mine();
    return q(t('gYou'), t('youS')) + (W.StudioScan ? '<div class="bx-g rx-scan">' + W.StudioScan.card() + '</div>' : '') +
      '<section class="rx-part bx-t bx-high bx-k-teal"><div class="rx-faces">' + f.map(function (x, i) { return '<div class="rx-cell"><span class="rx-face' + (i < LIM.faces ? ' is-on' : '') + '" role="img" aria-label="' + esc(t('faceA', {k: i + 1})) + '" style="background-image:url(data:image/jpeg;base64,' + x + ')"></span>' +
        '<button type="button" class="st-quiet rx-del' + (SURE === 'face:' + i ? ' is-sure' : '') + '" data-rx="faceDel" data-i="' + i + '" aria-label="' + esc(t('faceDel')) + '">' + esc(SURE === 'face:' + i ? t('sure') : t('del')) + '</button></div>'; }).join('') + '</div>' +
      '<div class="rx-two rx-takes"><button type="button" class="ld-btn ' + (f.length ? 'ld-btn--glass' : 'ld-btn--primary') + '" data-rx="selfie">' + IC.cam + '<span>' + esc(t('gTake')) + '</span></button>' +
      '<button type="button" class="ld-btn ld-btn--glass" data-rx="face">' + IC.pic + '<span>' + esc(t('gPick')) + '</span></button></div>' +
      '<p class="rx-fine rx-err" id="rxYouErr" role="status"></p></section>' +
      (own.length ? '<section class="rx-part bx-t bx-k-violet"><h3 class="rx-h3">' + esc(t('mineT')) + '</h3><div class="rx-faces rx-mine">' + own.map(function (x, i) { return '<button type="button" class="rx-face rx-pickme" data-rx="mine" data-i="' + i + '" aria-label="' + esc((t('mineA') + ': ' + x.label).slice(0, 140)) + '" style="background-image:url(&quot;' + esc(x.img) + '&quot;)"></button>'; }).join('') + '</div></section>' : '') +
      '<p class="rx-fine' + (hint ? ' rx-hint' : '') + '" role="status">' + esc(hint ? t(hint === 'small' ? 'faceSmall' : 'faceStudio') : t('facePlain')) + '</p>' +
      '<p class="rx-fine">' + esc(t('onlyYou')) + ' ' + esc(t('stays')) + '</p>' + foot(primary('youOk', t('gUse'), {off: !f.length}));
  }
  function paintYou() { var b = body('you'); if (b) b.innerHTML = youHTML(); }
  function pageYou() { SURE = ''; page('you', null, youHTML(), {onClose: function () { if (NEED === 'you' && faces().length) { MSG = ''; NEED = ''; } paintComp(); }}); lookAtFaces();
    /* a new phone: the photos kept for the person's videos stand there already */
    if (!faces().length && W.StudioMe) W.StudioMe.files().then(function (l) { if (l.length && !faces().length && AM().setFaces) { AM().setFaces(l); paintYou(); paintComp(); lookAtFaces(); } });
    var SP = W.StudioSpace; if (SP && SP.load) SP.load(acc()).then(function () { if (W.StudioVM && W.StudioVM.ready && !W.StudioVM.loaded()) return W.StudioVM.ready(); }).then(paintYou, paintYou); }
  /* a selfie with the front camera, or a photo from the library: the newest is the one the pictures are made from */
  function file(selfie) { return AM().pick('image/*', selfie ? 'user' : ''); }
  function keepFace(p) { if (!p) return; AM().setFaces([p].concat(faces())); SURE = ''; paintYou(); paintComp(); lookAtFaces(); }
  function faceFail() { var e = D.getElementById('rxYouErr'); if (e) e.textContent = t('faceFail'); }
  function addFace(selfie) {
    var a = AM(); if (!a.b64 || !a.setFaces || !a.pick) return;
    file(selfie).then(function (fl) { return fl ? a.b64(fl, 900) : ''; }).then(keepFace, faceFail);
  }
  /* 27 Dec 2026 (Emmanuel: "some of us already have pictures in our app, the thumbnails. We should be able to just use that ... click on
     the B-roll and it takes the thumbnail"): the person's own videos and photos in the Studio (studio/space.js: what the camera made,
     B-rolls, the trays), newest first. A tap makes that picture the photo of them: from a B-roll a sharp frame of the clip itself,
     else its small picture. Their own work only; never a video from the Swipe file, which shows other people. */
  function mine() {
    var SP = W.StudioSpace, out = [], seen = {}; if (!SP || !SP.lists) return out;
    try { var l = SP.lists(acc()); l.vid.concat(l.pho).forEach(function (x) { if (!x || !x.img || seen[x.img] || out.length >= 12) return; seen[x.img] = 1; out.push({k: x.k, id: String(x.id), img: x.img, label: x.label || ''}); }); } catch (e) { }
    return out;
  }
  function clipFrame(blob) {
    return new Promise(function (ok, no) { var v = D.createElement('video'), u = URL.createObjectURL(blob), end = function (f, a) { URL.revokeObjectURL(u); f(a); };
      v.muted = true; v.playsInline = true; v.preload = 'auto';
      v.onloadedmetadata = function () { v.currentTime = Math.min(1, (v.duration || 0) / 2); };
      v.onseeked = function () { try { var s = Math.min(1, 900 / Math.max(v.videoWidth, v.videoHeight, 1)), c = D.createElement('canvas'); c.width = Math.round(v.videoWidth * s); c.height = Math.round(v.videoHeight * s);
        c.getContext('2d').drawImage(v, 0, 0, c.width, c.height); end(ok, c.toDataURL('image/jpeg', 0.86).split(',')[1]); } catch (e) { end(no, e); } };
      v.onerror = function () { end(no, new Error('frame')); }; setTimeout(function () { end(no, new Error('frame')); }, 6000); v.src = u; });
  }
  function useMine(i) {
    var x = mine()[i], a = AM(), V = W.StudioVM; if (!x || !a.b64 || !a.setFaces) return;
    var small = function () { return a.b64(x.img, 900); };
    (x.k === 'roll' && V && V.blob ? V.blob(x.id).then(function (b) { return b ? clipFrame(b) : small(); }).catch(small) : small()).then(keepFace, faceFail);
  }

  /* ---------------- Like this: the saved Swipe file videos as pictures, the strongest first ---------------- */
  /* 31 Dec 2026 (Emmanuel: "I'm not seeing my whole playlist. I'm just seeing a few of them"): every saved video, by playlist (studio/pick-video.js) */
  var LIKE = {pl: '', n: 0};
  function likeHTML() {
    var ids = {}, l = C.picks(sw()); l.forEach(function (x) { ids[x.id] = 1; });
    var lv = LV() ? '<div class="rx-lv">' + LV().html(null) + '</div>' : '';
    if (!l.length || !W.StudioPickVideo) return q(t('likeT'), t('likeNone')) + lv;
    return q(t('likeT'), t('likeS')) + lv + '<p class="rx-fine">' + esc(t(C.anyViews(l) ? 'strong' : 'noViews')) + '</p>' + W.StudioPickVideo.html({pl: LIKE.pl, n: LIKE.n, on: comp().like, only: function (x) { return ids[String(x.id)]; }});
  }
  function likePick(id) { var c = comp(); c.like = id; c.cont = ''; if (likeCard() && C.silent(C.wordsOf(likeCard()))) c.format = 'text'; saveComp(); MSG = ''; NEED = ''; SAYNO = false; P.close('rx-like'); paintComp(); }
  /* a pasted video: it says the same words, in the person's language, and somebody talks in it unless nobody does in the original */
  function likePasted(id) { var c = comp(); c.say = 'same'; c.mode = 'video'; c.format = 'talk'; c.n = 0; likePick(id); }
  function pastePaint() { paintComp(); var pg = body('like', null); if (pg) pg.innerHTML = likeHTML(); }
  function pageLike() { LIKE = {pl: '', n: 0}; page('like', null, likeHTML()); }

  /* ---------------- Change the words: the scenes' words, the look, another hook ----------------
     What is changed here waits in the entry (d.next) and nothing of the video changes until "Make the video": its button says what
     the change costs (a clip whose words changed is made again; a new look makes the pictures again too). */
  var WRITING = '', HOOKING = '', HOOKMSG = '', saveT = 0, MIC = null;
  function nextOf(d) { if (!d.next) d.next = {scenes: d.scenes.map(function (x) { return {beat: x.beat, act: x.act, say: x.say}; }), look: d.look, hooks: (d.hooks || []).slice()}; return d.next; }
  /* a look's name; with none chosen the place is the "Like this" video's, or what the sentence says */
  function lookName(d, k) { return k === 'own' ? t(liked(d) ? 'lookLike' : 'lookOwn') : C.lookName(k, L, true); }
  function see(d, x, k, i) { var c = x.cont || (d.scenes[i] && d.scenes[i].cont); return c ? (t('seeCont') + ' ' + (x.act || '')).trim() : C.seeOf(x, k || d.look, L, true) || lookName(d, 'own'); }   /* a continued clip goes on from the picture before, whatever the look */
  function micHTML(forId) { return W.SpeechRecognition || W.webkitSpeechRecognition ? '<button type="button" class="ld-btn ld-btn--glass rx-mic" data-rx="mic" data-for="' + forId + '" aria-pressed="false" aria-label="' + esc(t('micA')) + '">' + IC.mic + '</button>' : ''; }
  function mic(forId, btn) {
    if (MIC) { try { MIC.stop(); } catch (e) { } return; }
    var SR = W.SpeechRecognition || W.webkitSpeechRecognition, el = D.getElementById(forId); if (!SR || !el) return;
    var r = new SR(), base = el.value.trim() ? el.value.trim() + ' ' : '', off = function () { MIC = null; if (btn.isConnected) { btn.classList.remove('is-on'); btn.setAttribute('aria-pressed', 'false'); } };
    r.lang = {en: 'en-US', de: 'de-DE', es: 'es-ES'}[outLang()]; r.interimResults = true;
    r.onresult = function (ev) { var o = ''; for (var i = 0; i < ev.results.length; i++) o += ev.results[i][0].transcript; el.value = (base + o).slice(0, +el.getAttribute('maxlength') || 400); el.dispatchEvent(new Event('input', {bubbles: true})); };
    r.onend = off; r.onerror = off; MIC = r; btn.classList.add('is-on'); btn.setAttribute('aria-pressed', 'true'); try { r.start(); } catch (e) { off(); }
  }
  function sceneHTML(d, x, i) {
    var p = C.sayProblem(x.say), n = C.words(x.say), nx = nextOf(d);
    var bad = p && p !== 'empty';   /* words still to write are asked for in the field itself, not marked as a mistake */
    return '<section class="ld-card ld-card--flat rx-scene' + (bad ? ' is-bad' : '') + '" data-i="' + i + '"><p class="rx-k">' + esc(t('scene', {k: i + 1})) + ' · ' + esc(C.beatName(x.beat, L)) + '</p>' +
      '<p class="rx-see"><b>' + esc(t('see')) + '</b> <span data-see="' + i + '">' + esc(see(d, x, nx.look, i)) + '</span></p>' +
      '<label class="rx-saylab" for="rxSay' + i + '"><b>' + esc(t('say')) + '</b><small data-count="' + i + '">' + esc(t('count', {n: n, m: LIM.sayWords})) + '</small></label>' +
      '<div class="rx-idea"><textarea class="ld-field rx-say" id="rxSay' + i + '" data-say="' + i + '" rows="3" maxlength="400" placeholder="' + esc(t('eEmpty')) + '" aria-label="' + esc(t('sayA', {k: i + 1})) + '">' + esc(x.say) + '</textarea>' + micHTML('rxSay' + i) + '</div>' +
      '<p class="rx-fine rx-err" data-err="' + i + '" role="status">' + esc((bad ? problemText(p) : '') || (i === 0 ? HOOKMSG : '')) + '</p>' +
      (i === 0 ? '<button type="button" class="ld-btn ld-btn--glass rx-hookbtn" data-rx="hook" aria-label="' + esc(t('hookA')) + '"' + (HOOKING || WRITING ? ' disabled' : '') + '>' + (HOOKING === d.id ? SPIN + esc(t('hookBusy')) : esc(t('hookNew'))) + '</button>' : '') + '</section>';
  }
  /* "Another hook": new words for the first scene only; the rest of the words and the look stay */
  function newHook(d) {
    var th = subj(d), nx = nextOf(d), x = nx.scenes[0]; if (HOOKING || WRITING || !x) return; HOOKING = d.id; HOOKMSG = ''; paintScript(d);
    var not = (nx.hooks || []).concat([x.say]).filter(Boolean).slice(-LIM.hooks), o = {src: C.allWords(d.words), own: th.name + ' ' + (d.idea || ''), not: not};
    call({action: 'remix_hook', read: d.read, thing: th, me: C.styleOf(acc(), L), lang: outLang(), src: o.src, scenes: nx.scenes.map(function (s2) { return {say: s2.say}; }), not: not}).then(function (j) {
      var sy = C.cleanHook(j, o); if (!sy) throw new Error('ai');
      nx.hooks = not; x.say = sy; HOOKING = ''; save(d); paintScript(d);
    }, function (e) { HOOKING = ''; var m = String(e && e.message || ''); HOOKMSG = (W.StudioHelper && W.StudioHelper.why(e)) || (m === 'limit' ? t('limit') : t('hookFail')); paintScript(d); if ((m === 'members_only' || m === 'sign_in') && AM().why) AM().why(e); });
  }
  function fitHTML(d) { return d.lookAi && d.lookWhy ? t('lookFit0', {look: lookName(d, d.lookAi), why: d.lookWhy}) : ''; }
  function looksHTML(d) {
    var nx = nextOf(d);
    return '<p class="ld-label">' + esc(t('lookQ')) + '</p><div class="rx-looks" role="group" aria-label="' + esc(t('lookQ')) + '">' + C.looksFor(true).map(function (k) {
      return '<button type="button" class="ld-chip" data-rx="look" data-k="' + k + '" aria-pressed="' + (nx.look === k) + '">' + esc(lookName(d, k)) + '</button>'; }).join('') + '</div>' +
      (fitHTML(d) ? '<p class="rx-fine rx-fit">' + esc(fitHTML(d)) + '</p>' : '') + '<p class="rx-fine">' + esc(t('lookS')) + '</p>';
  }
  /* the one button: what the change makes again and what that costs; nothing changed, nothing to make */
  function scriptFootHTML(d) {
    var nx = nextOf(d), plan = C.nextPlan(d), bad = WRITING === d.id || nx.scenes.some(function (x) { return C.sayProblem(x.say); });
    return primary('remake', t('gSendV') + credLabel(C.genCost(plan, CR, false).total), {off: bad || plan.same});
  }
  function scriptFoot(d) { var b = body('script', d), f = b && b.querySelector('.rx-foot'), m = b && b.querySelector('.rx-more'); if (f) f.innerHTML = scriptFootHTML(d); if (m) m.innerHTML = rewriteHTML(d); }
  function rewriteHTML(d) { var on = WRITING === d.id; return '<button type="button" class="st-quiet rx-rewrite" data-rx="rewrite"' + (on ? ' disabled' : '') + '>' + esc(on ? t('writing') : t('rewrite')) + '</button>'; }
  function scriptHTML(d) { return q(t('q5'), t('q5s')) + '<div class="rx-scenes">' + nextOf(d).scenes.map(function (x, i) { return sceneHTML(d, x, i); }).join('') + '</div>' + looksHTML(d) + '<p class="rx-fine rx-err" id="rxScriptErr" role="status"></p><div class="rx-more">' + rewriteHTML(d) + '</div>' + foot(scriptFootHTML(d)); }
  function paintScript(d) { var b = body('script', d); if (!b) return; var y = b.parentNode.scrollTop, row = b.querySelector('.rx-looks'), x0 = row ? row.scrollLeft : 0; b.innerHTML = scriptHTML(d); b.parentNode.scrollTop = y; row = b.querySelector('.rx-looks'); if (row) row.scrollLeft = x0; }
  function pageScript(d) { SURE = ''; HOOKMSG = ''; page('script', d, scriptHTML(d), {after: function (b) { var on = b.querySelector('.rx-looks [aria-pressed="true"]'), row = b.querySelector('.rx-looks'); if (on && row) row.scrollLeft = Math.max(0, on.offsetLeft - 16); },
    onClose: function () { clearTimeout(saveT); if (d.next && C.nextPlan(d).same) delete d.next; if (byId(d.id) === d) save(d); }}); loadCR(); }
  function sayInput(d, el) {
    var i = +el.getAttribute('data-say'), x = nextOf(d).scenes[i], b = body('script', d); if (!x || !b) return;
    var v = C.line(el.value, 1000); if (v === x.say) return;
    x.say = v;
    var p = C.sayProblem(v), c = b.querySelector('[data-count="' + i + '"]'), e = b.querySelector('[data-err="' + i + '"]'), card = el.closest('.rx-scene');
    if (c) c.textContent = t('count', {n: C.words(v), m: LIM.sayWords}); if (e) e.textContent = p === 'empty' ? '' : problemText(p); if (card) card.classList.toggle('is-bad', !!p && p !== 'empty');
    scriptFoot(d); clearTimeout(saveT); saveT = setTimeout(function () { save(d); }, 400);
  }
  function setLook(d, k) {
    var nx = nextOf(d), b = body('script', d); if (nx.look === k || C.looksFor(true).indexOf(k) < 0) return;
    nx.look = k; save(d);
    if (!b) return;
    b.querySelectorAll('[data-rx="look"]').forEach(function (c) { c.setAttribute('aria-pressed', String(c.getAttribute('data-k') === k)); });
    nx.scenes.forEach(function (x, i) { var s2 = b.querySelector('[data-see="' + i + '"]'); if (s2) s2.textContent = see(d, x, k, i); });
    scriptFoot(d);
  }
  function scriptSay(e) { var m = String(e && e.message || ''), el = D.getElementById('rxScriptErr'); if ((m === 'members_only' || m === 'sign_in') && AM().why) return AM().why(e); if (el) el.textContent = (W.StudioHelper && W.StudioHelper.why(e)) || (m === 'limit' ? t('limit') : m === 'claim' ? t('claim') : t('fail')); }
  /* "Write it again": new words for every scene, in the same length */
  function rewrite(d) {
    if (WRITING || HOOKING) return; WRITING = d.id; scriptFoot(d);
    script(d, nextOf(d).scenes.length).then(function (got) { WRITING = ''; var nx = nextOf(d); nx.scenes = got.scenes; nx.hooks = []; save(d); paintScript(d); }, function (e) { WRITING = ''; scriptFoot(d); scriptSay(e); });
  }
  /* "Make the video": the change is taken over. What stays the same keeps its picture and its clip; the rest is made again. */
  function remake(d) {
    clearTimeout(saveT); var nx = d.next, plan = C.nextPlan(d), bad = -1, r = running(), err = D.getElementById('rxScriptErr'); if (!nx || plan.same || WRITING === d.id) return;
    nx.scenes.forEach(function (x, i) { if (bad < 0 && C.sayProblem(x.say)) bad = i; });
    if (bad >= 0) { var f = D.getElementById('rxSay' + bad); if (f) { f.focus(); f.scrollIntoView({block: 'center'}); } return; }
    if (r && r !== d) { if (err) err.textContent = t('gOne'); return; }
    if (!gate()) return;
    if (!faces().length && plan.pics) { if (err) err.textContent = t('needFace'); return; }
    if (lack(C.genCost(plan, CR, false).total, err)) return;
    var list = nx.scenes.map(function (x, i) { var o = d.scenes[i], k = plan.keep[i], s2 = C.sceneNew(x);
      if (k.pic) { s2.pic = 'ok'; if (o.cont) s2.cont = true; } else del('pic:' + d.id + ':' + i);
      if (k.vid) s2.vid = 'ok'; else del('clip:' + d.id + ':' + i);
      if (o && o.sps) s2.sps = o.sps; return s2; });
    for (var i = list.length; i < d.scenes.length; i++) { del('pic:' + d.id + ':' + i); del('clip:' + d.id + ':' + i); }
    d.scenes = list; d.look = nx.look; d.hooks = nx.hooks; d.joined = ''; d.edit = ''; delete d.next; del('final:' + d.id); del('cut:' + d.id + ':'); setRoad(d);
    P.close('rx-script'); SURE = ''; toTop(); go(d);
  }

  /* ---------------- Film it myself: the Studio's own camera, with the words as its shot list ---------------- */
  function spTexts(x) { var a = acc(), l = (a && a.spoken) || [], s0 = String(x.say || '').trim(), ids = x.sps || []; return l.filter(function (q2) { return q2 && (ids.indexOf(q2.id) >= 0 || String(q2.text || '').trim() === s0); }); }
  function spTaken(x) { var SP = W.StudioSpoken; return SP && SP.takes ? spTexts(x).filter(function (q2) { return SP.takes(q2.id) > 0; }) : []; }
  function spText(x) { return spTaken(x)[0] || spTexts(x)[0] || null; }
  function filmedAt(d, i) { return spTaken(d.scenes[i]).length > 0; }
  function filmedOld(d, i) { var x = d.scenes[i], s0 = String(x.say || '').trim(), l = spTaken(x); return l.length > 0 && !l.some(function (q2) { return String(q2.text || '').trim() === s0; }); }
  function filmedN(d) { var n = 0; d.scenes.forEach(function (x, i) { if (filmedAt(d, i)) n++; }); return n; }
  function filmHTML(d) {
    var next = -1; d.scenes.forEach(function (x, i) { if (next < 0 && !filmedAt(d, i)) next = i; });
    return q(t('qFilm'), t('qFilmS')) + '<div class="rx-scenes">' + d.scenes.map(function (x, i) { var done = filmedAt(d, i);
      return '<section class="ld-card ld-card--flat rx-scene"><p class="rx-k">' + esc(t('scene', {k: i + 1})) + (done ? '<span class="rx-filmed">' + IC.ok + esc(t(filmedOld(d, i) ? 'filmedOld' : 'filmed')) + '</span>' : '') + '</p>' +
        '<p class="rx-see"><b>' + esc(t('see')) + '</b> ' + esc(see(d, x)) + '</p>' + (x.say ? '<p class="rx-see rx-says"><b>' + esc(t('say')) + '</b> ' + esc(x.say) + '</p>' : '') +
        '<button type="button" class="ld-btn ' + (i === next ? 'ld-btn--primary' : 'ld-btn--glass') + ' ld-btn--block rx-filmbtn" data-rx="filmGo" data-i="' + i + '">' + esc(t(done ? 'filmAgain' : 'filmGo', {k: i + 1})) + '</button></section>'; }).join('') + '</div>' +
      '<p class="rx-fine rx-err" id="rxFilmErr" role="status"></p>' +
      (filmedN(d) ? '<button type="button" class="ld-btn ld-btn--glass ld-btn--block" data-rx="filmEdit">' + esc(t('filmEdit')) + '</button>' : '') + '<p class="rx-fine">' + esc(t('filmFine')) + '</p>';
  }
  var FILMOBS = null;
  function paintFilm(d) { var b = body('film', d); if (!b) return; var y = b.parentNode.scrollTop; b.innerHTML = filmHTML(d); b.parentNode.scrollTop = y; }
  function pageFilm(d) {
    var SP = W.StudioSpoken; try { if (SP && SP.load) SP.load(acc()); } catch (e) { }
    page('film', d, filmHTML(d), {onClose: function () { if (FILMOBS) { FILMOBS.disconnect(); FILMOBS = null; } }});
    /* the camera is the Studio's own screen over this page: when it has gone again, the page shows what was filmed */
    if (FILMOBS) FILMOBS.disconnect();
    if (W.MutationObserver) { var tm = 0; FILMOBS = new W.MutationObserver(function () { clearTimeout(tm); tm = setTimeout(function () { paintFilm(d); }, 400); }); FILMOBS.observe(D.body, {childList: true}); }
    setTimeout(function () { paintFilm(d); }, 700);   /* the takes are read from the phone a moment after the page is there */
  }
  function filmGo(d, i) {
    var SP = W.StudioSpoken, x = d.scenes[i], err = D.getElementById('rxFilmErr'), ok = false; if (!x) return;
    try { ok = !!(SP && SP.record && SP.record(acc(), {text: x.say, notes: t('scene', {k: i + 1}) + ': ' + see(d, x)})); } catch (e) { ok = false; }
    if (ok) { var s0 = String(x.say || '').trim(), ids = (x.sps || []).slice(); (acc().spoken || []).forEach(function (q2) { if (q2 && String(q2.text || '').trim() === s0 && ids.indexOf(q2.id) < 0) ids.push(q2.id); }); x.sps = ids.slice(-6); save(d); }
    if (err) err.textContent = ok ? '' : t('filmNo');
  }
  function filmEdit(d) {
    var SP = W.StudioSpoken, l = (acc().spoken || []), at = -1; d.scenes.forEach(function (x, i) { var tx = spText(x); if (at < 0 && tx && filmedAt(d, i)) at = l.indexOf(tx); });
    if (SP && SP.feed && at >= 0) SP.feed(acc(), at);
  }

  /* ---------------- taps and typing ---------------- */
  function cur(el) { var pg = el.closest('.rx-page'), card = el.closest('.rx-card'); return card ? byId(card.getAttribute('data-id')) : pg && pg.__rx ? byId(pg.__rx) : null; }
  /* a second tap within a few seconds does what the first one asked about */
  function twice(key, repaint) { if (SURE === key) { SURE = ''; return true; } SURE = key; repaint(); setTimeout(function () { if (SURE === key) { SURE = ''; repaint(); } }, 4000); return false; }
  D.addEventListener('click', function (e) {
    var pv = e.target.closest && e.target.closest('[data-pv]');
    if (pv && pv.closest('.rx-page')) {
      var a = pv.getAttribute('data-pv'), z = pv.getAttribute('data-v'), pg = body('like', null); if (a === 'pick') return likePick(z); if (a === 'pl') LIKE = {pl: z, n: 0}; else LIKE.n = +z;
      if (pg) { var row = pg.querySelector('.pv-chips'), at = row ? row.scrollLeft : 0; pg.innerHTML = likeHTML(); if ((row = pg.querySelector('.pv-chips'))) row.scrollLeft = at; } return;
    }
    var b = e.target.closest && e.target.closest('[data-rx]'); if (!b || !b.closest('.rx-page')) return;
    var k = b.getAttribute('data-rx'), d = cur(b), i = +b.getAttribute('data-i'), id = b.getAttribute('data-id') || '', c = comp();
    if (k === 'send') return send();
    if (k === 'you') return pageYou();
    if (k === 'like') return pageLike();
    if (k === 'likeOut') { c.like = ''; saveComp(); MSG = ''; SAYNO = false; return paintComp(); }
    /* 29 Dec 2026: the words question, the look, and the ways that work when the app's own maker is off */
    if (k === 'tongue') { c.tongue = b.getAttribute('data-l') || ''; if (LG()) LG().remember(c.tongue); LGOPEN = false; saveComp(); return paintBar(); }
    if (k === 'tongueMore') { LGOPEN = !LGOPEN; paintBar(); if (LGOPEN) { var li = D.getElementById('rxLang'); if (li) li.focus(); } return; }
    if (k === 'rolls') { c.rolls = +b.getAttribute('data-k'); c.rollsOf = c.like; saveComp(); return paintBar(); }
    if (k === 'roll') { c.scene = b.getAttribute('data-k') === 'scene'; saveComp(); return paintBar(); }
    if (k === 'talkSee') return W.StudioTalk.open(); if (k === 'asMe') { if (!W.StudioTalk.has()) return W.StudioTalk.open(); c.asMe = !c.asMe; saveComp(); return paintBar(); }
    if (k === 'sayMode') { var sk = b.getAttribute('data-k') === 'same' ? 'same' : 'own'; SAYNO = sk === 'same' && !sayCan(); if (!SAYNO) { c.say = sk; saveComp(); } MSG = ''; return paintBar(); }
    if (k === 'wear') return pageWear();
    if (k === 'wearPic') return wearPic();
    if (k === 'wearPicOut') { c.wearPic = false; saveComp(); del('wear:comp'); paintWear(); return paintComp(); }
    if (k === 'wearOk') return wearOk();
    if (k === 'wearSelf' || k === 'wearLike') { c.wear = ''; c.wearPic = false; c.clothes = k === 'wearLike' ? 'video' : ''; del('wear:comp'); saveComp(); paintWear(); return paintComp(); }
    if (k === 'spot') return pageSpot();
    if (k === 'spotPic') return spotPic();
    if (k === 'spotOut' || k === 'spotLike' || k === 'spotMe') { c.placePic = false; c.where = k === 'spotMe' ? id : ''; del('place:comp'); saveComp(); paintSpot(); return paintComp(); }
    if (k === 'spotOk') return P.close('rx-spot');
    if (k === 'sort') { c.format = b.getAttribute('data-k') === 'text' ? 'text' : 'talk'; SAYNO = false; MSG = ''; saveComp(); return paintComp(); }
    if (k === 'burn') { c.burn = b.getAttribute('data-k') !== 'me'; saveComp(); return paintBar(); }
    if (k === 'camSelf') return camSelf();
    if (k === 'connect') return connect();
    if (k === 'filmSelf') return filmSelf();
    if (k === 'recheck') return recheck();
    if (k === 'allEarly') { ALL = true; return paintEarly(); }
    if (k === 'showJob') { CURJ = id; CUR = ''; SURE = ''; paintStage(); return toTop(); }
    if (k === 'jobSave' || k === 'jobText' || k === 'jobDrop' || k === 'jobHand') { var jc = b.closest('[data-job]'), jb = jc ? jobBy(jc.getAttribute('data-job')) : null; if (!jb) return; return k === 'jobSave' ? jobSave(jb) : k === 'jobText' ? HO().text(jb) : k === 'jobHand' ? jobHand(jb) : jobDrop(jb); }
    if (k === 'contOut') { c.cont = ''; saveComp(); MSG = ''; return paintComp(); }
    if (k === 'mode') { c.mode = b.getAttribute('data-k') === 'photo' ? 'photo' : 'video'; saveComp(); MSG = ''; return paintBar(); }
    if (k === 'len') { c.n = planNow().n % LIM.scenesMax + 1; saveComp(); MSG = ''; return paintBar(); }
    if (k === 'model') return pageModel();
    if (k === 'modelPick') return pickModel(id);
    if (k === 'key') return pageKey();
    if (k === 'selfie' || k === 'face') return addFace(k === 'selfie');
    if (k === 'mine') return useMine(i);
    if (k === 'faceDel') { if (!twice('face:' + i, paintYou)) return; var f = faces(); f.splice(i, 1); AM().setFaces(f); paintYou(); return paintComp(); }
    if (k === 'youOk') return P.close('rx-you');
    if (k === 'show') { CUR = id; CURJ = ''; SURE = ''; paintStage(); return toTop(); }
    if (k === 'mic') return mic(b.getAttribute('data-for'), b);
    if (!d) return;
    if (k === 'sound') return sound(d, b);
    if (k === 'retry') return retry(d);
    if (k === 'toAsst') return toAsst(d);
    if (k === 'again') return d.still ? move(d, d.scenes[0].say) : again(d);
    if (k === 'move') return move(d);
    if (k === 'cont') { c.cont = d.id; saveComp(); MSG = ''; NEED = ''; paintComp(); var tx = D.getElementById('rxText'); if (tx) tx.focus(); return; }
    if (k === 'words') { took(d); return pageScript(d); }
    if (k === 'film') { took(d); return pageFilm(d); }
    if (k === 'cap') return setCap(d);
    if (k === 'toStudio') return files(d).then(function (l) { if (!l.length) return tell(t('gone')); W.StudioVM.add(l); tell(t('inStudio')); });
    if (k === 'drop') return drop(d);
    if (k === 'save') return saveVideo(d);
    if (k === 'share') return shareVideo(d);
    if (k === 'look') return setLook(d, b.getAttribute('data-k'));
    if (k === 'hook') return newHook(d);
    if (k === 'rewrite') return rewrite(d);
    if (k === 'remake') return remake(d);
    if (k === 'filmGo') return filmGo(d, i);
    if (k === 'filmEdit') return filmEdit(d);
  });
  D.addEventListener('input', function (e) {
    var el = e.target; if (!el || !el.closest || !el.closest('.rx-page')) return;
    if (el.id === 'rxText') { comp().text = el.value; saveComp(true); grow(); if (MSG || NEED) { MSG = ''; NEED = ''; paintComp(); } else paintBar(); return; }
    if (el.id === 'rxWear') { comp().wear = String(el.value || '').slice(0, LIM.wear); saveComp(true); var we = D.getElementById('rxWearErr'); if (we) we.textContent = ''; return; }
    if (el.hasAttribute('data-say')) { var d = cur(el); if (d) sayInput(d, el); }
  });
  /* a keyboard with keys: Ctrl or Cmd and Enter sends */
  D.addEventListener('keydown', function (e) { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey) && e.target && e.target.id === 'rxText') { e.preventDefault(); send(); } });

  W.StudioRemix = {open: open, from: from, count: function () { return drafts().length; }, title: function () { return t('rowT'); }, sub: function () { return t('rowS'); }, paste: {pick: likePasted, paint: pastePaint},
    _poll: function (ms) { POLL = ms; }, _find: function (ms) { FIND = ms; }, _fresh: function (ms) { FRESH = ms; }, _noStore: function () { return noStore; }};
})(window, document);
